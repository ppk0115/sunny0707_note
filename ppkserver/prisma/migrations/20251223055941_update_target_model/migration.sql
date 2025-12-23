-- AlterTable
ALTER TABLE `target` ADD COLUMN `completedTimes` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `totalTimes` INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN `type` VARCHAR(191) NULL,
    ADD COLUMN `weekdays` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `note` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `categoryId` INTEGER NULL,
    `title` VARCHAR(255) NOT NULL,
    `content` TEXT NULL,
    `createTime` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updateTime` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `Note_categoryId_fkey`(`categoryId`),
    INDEX `Note_userId_categoryId_idx`(`userId`, `categoryId`),
    INDEX `Note_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `note` ADD CONSTRAINT `Note_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `category`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `note` ADD CONSTRAINT `Note_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
