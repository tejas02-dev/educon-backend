import express from 'express';
import db from './drizzle/index.js';
import {registrationTable, payments, nominations} from './drizzle/schema.js';
import {eq} from 'drizzle-orm';
import Razorpay from 'razorpay';
import { validateWebhookSignature } from 'razorpay/dist/utils/razorpay-utils.js';
import multer from 'multer';
import path from "path";
import fs from "fs";
import rateLimit from "express-rate-limit";
import cors from "cors";
const app=express();
const PORT = process.env.PORT??5500;

app.disable('x-powered-by');
app.set("trust proxy", 1);

app.use(
    cors({
      origin: process.env.FRONTEND_URL, // or your frontend URL
      methods: ["GET", "POST", "PUT", "DELETE"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );
  
app.use(express.json());


const expressRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 15 minutes
  max: 15, // limit each IP
  message: { status: "Error", message: "Too many requests, try again later." },
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false,  // Disable `X-RateLimit-*` headers
});

app.use(expressRateLimiter);


const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const name = (req.body.fullName || "unknown").replace(/[^a-z0-9]/gi, "_");
    const category = (req.body.awardCategory || "general").replace(/[^a-z0-9]/gi, "_");
    const ext = path.extname(file.originalname); // still keep the correct file extension (.pdf)

    cb(null, `${name}-${category}-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new Error("Only PDF files are allowed"));
    }
    cb(null, true);
  },
});




const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const REGISTRATION_AMOUNT = 500;


app.get('/', (req,res)=>{
    res.status(200).json("Hello World Open");
});

app.post('/register',async (req,res)=>{
    try{
        const {fullName,
            email,
            phoneNumber,
            alternatePhone,
            instituteName,
            subjects,
            designation,
            address,
            city,
            state,
            pincode
        } = req.body;
        const [registration] = await db.select().from(registrationTable).where(eq(registrationTable.email,email));

        let registerFormId= null;
        if(!registration)
        {
            //New registration
             const [result] = await db.insert(registrationTable).values({
                fullName,
                email,
                phoneNumber,
                alternatePhone,
                instituteName,
                designation,
                subjects: JSON.stringify(subjects),
                address,
                city,
                state,
                pincode,
                ip: req.ip,
                userAgent: req.headers["user-agent"],
                status: "pending"
            });            
            registerFormId =result.insertId;
        }
        else
        {
            registerFormId = registration.id;
            //Registration already exists
            //Check if payment is made
            if(registration.status === 'paid'){
                return res.status(400).json({status:"Error",message:'You have already registered and paid.'});
            }
        }

        //create a new order
        const amount = REGISTRATION_AMOUNT * 100;
        const order = await razorpay.orders.create({
            amount,
            currency:"INR",
            receipt:`reg_${registerFormId}_${Date.now()}`,
        });
        //insert order into payments table

       await db.insert(payments).values({
        registrationTableId: registerFormId,
        razorpayOrderId: order.id,
        amount: amount/100,
        currency: "INR",
        status: "created"
        });

        return res.status(200).json({
        status: "ok",
        orderId: order.id,
        amount,
        currency: "INR",
        registerFormId,
        key: process.env.RAZORPAY_KEY_ID
        });
    }catch(err){
        return res.status(500).json({status:"Error", message:"Something went wrong"});
    }
});

app.post('/verify-payment', async(req,res)=>{
    const {razorpay_order_id,razorpay_payment_id, razorpay_signature} = req.body;
    const secret = razorpay.key_secret;
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    try{
        const isValidSignature = validateWebhookSignature(body,razorpay_signature,secret);
        if(isValidSignature)
        {
            //update order and registration
            const [existingOrder] = await db.select().from(payments).where(eq(payments.razorpayOrderId,razorpay_order_id));
            if(existingOrder)
            {
                await db.update(payments)
                .set({
                    status: "paid",
                    razorpayPaymentId: razorpay_payment_id,
                    razorpaySignature: razorpay_signature
                })
                .where(eq(payments.razorpayOrderId, razorpay_order_id));

                // Update registration status
                await db.update(registrationTable)
                .set({ status: "paid" })
                .where(eq(registrationTable.id, existingOrder.registrationTableId));
            }
            res.status(200).json({status: "ok",amount: existingOrder.amount});
        }else{
            res.status(400).json({status: "Verification Failed"});
        }
    } 
    catch(err){
        res.status(500).json({status:"Error",message:"Error verifying payment"});
    }
});

app.post('/nominate', upload.single("profilePdf") ,async (req,res)=>{
    try{
        const {
            fullName,
            phoneNumber,
            email,
            instituteName,
            designation,
            experienceYears,
            address,
            awardCategory,
            opinion,
        } = req.body;
        const [registration] = await db.select().from(registrationTable).where(eq(registrationTable.email,email));

        if(!registration || registration.status !== "paid")
        {
            if (req.file) {
                const filePath = path.join(process.cwd(), "uploads", req.file.filename);
                fs.unlink(filePath, (err) => {
                  if (err) console.error("Failed to delete orphan file:", err);
                });
            }
            return res.status(400).json({status:"Error", message:"You must complete registration and pay the registration fee before nominating yourself"});
        }
        let profilePdfPath = null;
        if (req.file) {
        profilePdfPath = req.file.filename; // relative path to serve later
        }
        await db.insert(nominations).values({
            fullName:fullName,
            email:email,
            phoneNumber:phoneNumber,
            instituteName:instituteName,
            designation:designation,
            address:address,
            opinion:opinion,
            experience: parseInt(experienceYears, 10),
            awardCategory:awardCategory,
            profilePdfLink: profilePdfPath,
        });

        return res.status(200).json({
            status: "ok",
            message: "Nomination submitted successfully",
        });
    }
    catch(err)
    {
        return res.status(500).json({
            status: "Error",
            message: "Something went wrong while submitting nomination",
        });
    }
});

app.get('/payment-success',(req,res)=>{
    window.location=`${process.env.FRONTEND_URL}/payment-success`;  
})

app.listen(PORT,()=>{
    console.log(`Server is running on ${PORT}`);
})