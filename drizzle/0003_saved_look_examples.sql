ALTER TABLE saved_looks
  ADD COLUMN isSeededDemo BOOLEAN NOT NULL DEFAULT FALSE;
--> statement-breakpoint
UPDATE saved_looks AS look
INNER JOIN users AS account ON account.id = look.userId
SET look.isSeededDemo = TRUE
WHERE account.email = 'demo@fitcheck.ai'
  AND look.id IN ('demo-look-office', 'demo-look-weekend');
