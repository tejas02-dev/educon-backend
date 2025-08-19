CREATE TABLE `nominations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`full_name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`phone_number` varchar(20) NOT NULL,
	`institute_name` varchar(255),
	`designation` varchar(255) NOT NULL,
	`address` text NOT NULL,
	`opinion` text NOT NULL,
	`experience` int NOT NULL,
	`award_category` text,
	`profile_link` varchar(255) NOT NULL,
	`ip` varchar(45),
	`user_agent` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `nominations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`register_form_id` int NOT NULL,
	`razorpay_order_id` varchar(191) NOT NULL,
	`razorpay_payment_id` varchar(191),
	`razorpay_signature` varchar(500),
	`amount` decimal(10,2) NOT NULL,
	`currency` varchar(10) NOT NULL DEFAULT 'INR',
	`status` enum('created','paid','failed','refunded','abandoned') NOT NULL DEFAULT 'created',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `registration_table` (
	`id` int AUTO_INCREMENT NOT NULL,
	`full_name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`phone_number` varchar(20) NOT NULL,
	`alternate_phone` varchar(20),
	`institute_name` varchar(255),
	`designation` varchar(255),
	`subjects` text,
	`address` text,
	`city` varchar(100),
	`state` varchar(100),
	`pincode` varchar(20),
	`ip` varchar(45),
	`user_agent` text,
	`status` enum('pending','paid','cancelled') NOT NULL DEFAULT 'pending',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `registration_table_id` PRIMARY KEY(`id`),
	CONSTRAINT `registration_table_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `payments_register_form_id_registration_table_id_fk` FOREIGN KEY (`register_form_id`) REFERENCES `registration_table`(`id`) ON DELETE cascade ON UPDATE no action;