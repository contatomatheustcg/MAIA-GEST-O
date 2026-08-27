CREATE TABLE `activityLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`entityType` varchar(80) NOT NULL,
	`entityId` int NOT NULL,
	`action` varchar(120) NOT NULL,
	`beforeValue` text,
	`afterValue` text,
	`actorId` int NOT NULL,
	`occurredAt` bigint NOT NULL,
	CONSTRAINT `activityLogs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `businessSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`settingKey` varchar(120) NOT NULL,
	`settingValue` text NOT NULL,
	`updatedBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `businessSettings_id` PRIMARY KEY(`id`),
	CONSTRAINT `businessSettings_settingKey_unique` UNIQUE(`settingKey`)
);
--> statement-breakpoint
CREATE TABLE `commissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sellerId` int NOT NULL,
	`ratePercent` decimal(7,3) NOT NULL DEFAULT '0',
	`active` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `commissions_id` PRIMARY KEY(`id`),
	CONSTRAINT `commission_seller_unique` UNIQUE(`sellerId`)
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(180) NOT NULL,
	`document` varchar(40),
	`contactName` varchar(140),
	`phone` varchar(40),
	`email` varchar(320),
	`notes` varchar(500),
	`active` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `customers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `finishes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`additionalPrice` decimal(14,2) NOT NULL DEFAULT '0',
	`active` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `finishes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `materialConsumptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`serviceOrderId` int NOT NULL,
	`materialId` int NOT NULL,
	`widthUsed` decimal(10,3) NOT NULL,
	`lengthUsed` decimal(10,3) NOT NULL,
	`areaUsed` decimal(14,4) NOT NULL,
	`wastePercentSnapshot` decimal(7,3) NOT NULL,
	`quantityDebited` decimal(14,4) NOT NULL,
	`costPerSquareMeterSnapshot` decimal(14,4) NOT NULL,
	`totalCost` decimal(14,2) NOT NULL,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `materialConsumptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `materials` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`code` varchar(80),
	`materialType` varchar(80) NOT NULL,
	`unit` varchar(24) NOT NULL DEFAULT 'm²',
	`stockQuantity` decimal(14,3) NOT NULL DEFAULT '0',
	`width` decimal(10,3),
	`length` decimal(10,3),
	`costPerSquareMeter` decimal(14,4) NOT NULL DEFAULT '0',
	`wastePercent` decimal(7,3) NOT NULL DEFAULT '0',
	`supplier` varchar(180),
	`minimumStock` decimal(14,3) NOT NULL DEFAULT '0',
	`active` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `materials_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `orderStageEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`serviceOrderId` int NOT NULL,
	`workflow` enum('production','shipping') NOT NULL,
	`fromStage` varchar(48),
	`toStage` varchar(48) NOT NULL,
	`responsibleId` int NOT NULL,
	`occurredAt` bigint NOT NULL,
	`durationMinutes` int NOT NULL DEFAULT 0,
	`note` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `orderStageEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `priceRules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`productId` int,
	`ruleType` enum('fixed','per_square_meter','per_unit') NOT NULL DEFAULT 'fixed',
	`amount` decimal(14,2) NOT NULL,
	`active` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `priceRules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `printProducts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`description` varchar(500),
	`defaultPrice` decimal(14,2) NOT NULL DEFAULT '0',
	`active` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `printProducts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `salesGoals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sellerId` int NOT NULL,
	`monthKey` varchar(7) NOT NULL,
	`targetValue` decimal(14,2) NOT NULL DEFAULT '0',
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `salesGoals_id` PRIMARY KEY(`id`),
	CONSTRAINT `sales_goals_seller_month_unique` UNIQUE(`sellerId`,`monthKey`)
);
--> statement-breakpoint
CREATE TABLE `serviceOrders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`osNumber` varchar(32) NOT NULL,
	`customerId` int NOT NULL,
	`productId` int NOT NULL,
	`finishId` int,
	`materialId` int,
	`quantity` decimal(14,2) NOT NULL,
	`width` decimal(10,3),
	`height` decimal(10,3),
	`dueAt` bigint NOT NULL,
	`priority` enum('normal','high','urgent') NOT NULL DEFAULT 'normal',
	`sellerId` int NOT NULL,
	`quotedValue` decimal(14,2) NOT NULL,
	`materialCostSnapshot` decimal(14,2) NOT NULL DEFAULT '0',
	`productionStatus` enum('new','art','print','finishing','completed') NOT NULL DEFAULT 'new',
	`shippingStatus` enum('waiting','picking','ready','delivered') NOT NULL DEFAULT 'waiting',
	`notes` varchar(1000),
	`shippingResponsibleId` int,
	`deliveredAt` bigint,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `serviceOrders_id` PRIMARY KEY(`id`),
	CONSTRAINT `serviceOrders_osNumber_unique` UNIQUE(`osNumber`)
);
--> statement-breakpoint
CREATE TABLE `staffProfiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`appRole` enum('manager','supervisor','seller','print_operator','finishing_operator','shipping_operator') NOT NULL DEFAULT 'seller',
	`canSeeCosts` int NOT NULL DEFAULT 0,
	`active` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `staffProfiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `staff_profile_user_unique` UNIQUE(`userId`)
);
