-- Deleting a contact message moves it to the Inbox's Deleted view, stamped
-- with when; from there it can be restored or deleted for good.
ALTER TABLE messages ADD COLUMN deleted_at INTEGER;
