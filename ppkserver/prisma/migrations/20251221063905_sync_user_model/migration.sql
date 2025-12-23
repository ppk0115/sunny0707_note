/*
  Warnings:

  - You are about to drop the column `avatar` on the `user` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId,type,name]` on the table `Category` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `updatedAt` to the `User` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `category` DROP FOREIGN KEY `Category_userId_fkey`;

-- DropIndex
DROP INDEX `Category_userId_name_key` ON `category`;

-- AlterTable
ALTER TABLE `category` ADD COLUMN `type` VARCHAR(191) NOT NULL DEFAULT 'note',
    MODIFY `name` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `user` DROP COLUMN `avatar`,
    ADD COLUMN `avatarUrl` VARCHAR(191) NULL,
    ADD COLUMN `gender` INTEGER NULL,
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL,
    MODIFY `nickname` VARCHAR(191) NULL;

-- CreateIndex
CREATE INDEX `Category_userId_type_idx` ON `Category`(`userId`, `type`);

-- CreateIndex
CREATE UNIQUE INDEX `Category_userId_type_name_key` ON `Category`(`userId`, `type`, `name`);

-- AddForeignKey
ALTER TABLE `Category` ADD CONSTRAINT `Category_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
