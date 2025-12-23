/*
  Warnings:

  - You are about to drop the column `times` on the `checkinrecord` table. All the data in the column will be lost.
  - You are about to alter the column `title` on the `note` table. The data in that column could be lost. The data in that column will be cast from `VarChar(255)` to `VarChar(191)`.
  - You are about to drop the column `completedTimes` on the `target` table. All the data in the column will be lost.
  - You are about to drop the column `totalTimes` on the `target` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `target` table. All the data in the column will be lost.
  - You are about to drop the column `weekdays` on the `target` table. All the data in the column will be lost.
  - Added the required column `updatedAt` to the `CheckinRecord` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `note` DROP FOREIGN KEY `Note_userId_fkey`;

-- AlterTable
ALTER TABLE `checkinrecord` DROP COLUMN `times`,
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL;

-- AlterTable
ALTER TABLE `note` MODIFY `title` VARCHAR(191) NOT NULL,
    MODIFY `content` VARCHAR(191) NULL,
    MODIFY `createTime` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    MODIFY `updateTime` DATETIME(3) NOT NULL;

-- AlterTable
ALTER TABLE `target` DROP COLUMN `completedTimes`,
    DROP COLUMN `totalTimes`,
    DROP COLUMN `type`,
    DROP COLUMN `weekdays`;

-- AddForeignKey
ALTER TABLE `Note` ADD CONSTRAINT `Note_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
