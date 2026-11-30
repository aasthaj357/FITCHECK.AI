CREATE TABLE `app_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tokenHash` varchar(64) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `app_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `app_sessions_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
CREATE TABLE `saved_looks` (
	`id` varchar(64) NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`occasion` varchar(80) NOT NULL,
	`explanation` text NOT NULL,
	`itemIds` json NOT NULL,
	`alternatives` json NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `saved_looks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `wardrobe_items` (
	`id` varchar(64) NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(180) NOT NULL,
	`category` varchar(48) NOT NULL,
	`color` varchar(80) NOT NULL,
	`style` varchar(120) NOT NULL,
	`season` varchar(100) NOT NULL,
	`occasionTags` json NOT NULL,
	`imageUrl` text NOT NULL,
	`imageKey` varchar(512),
	`notes` text,
	`usageCount` int NOT NULL DEFAULT 0,
	`lastWornAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `wardrobe_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `passwordHash` varchar(255);--> statement-breakpoint
ALTER TABLE `users` ADD `preferences` json;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_email_unique` UNIQUE(`email`);--> statement-breakpoint
ALTER TABLE `app_sessions` ADD CONSTRAINT `app_sessions_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `saved_looks` ADD CONSTRAINT `saved_looks_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `wardrobe_items` ADD CONSTRAINT `wardrobe_items_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;