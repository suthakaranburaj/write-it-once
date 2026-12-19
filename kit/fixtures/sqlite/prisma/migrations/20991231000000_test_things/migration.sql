CREATE TABLE "test_things" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "owner_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "seen_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    "deleted_at" DATETIME,
    CONSTRAINT "test_things_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "test_things" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- The name has to be unique only among the rows that are not deleted.
CREATE UNIQUE INDEX "test_things_name_key" ON "test_things"("name") WHERE "deleted_at" IS NULL;
