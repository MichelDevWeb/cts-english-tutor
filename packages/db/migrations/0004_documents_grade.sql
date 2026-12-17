-- T1.2: a document is tagged with a grade even when no Unit is chosen.
ALTER TABLE `source_documents` ADD `grade_id` text REFERENCES grades(id) ON DELETE set null;
