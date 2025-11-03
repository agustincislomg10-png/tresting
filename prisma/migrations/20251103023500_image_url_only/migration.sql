-- Alter ForumPost to store only imageUrl
ALTER TABLE `forum_posts`
  ADD COLUMN `imageUrl` VARCHAR(191) NULL,
  DROP COLUMN `image`,
  DROP COLUMN `imageType`,
  DROP COLUMN `imageName`;