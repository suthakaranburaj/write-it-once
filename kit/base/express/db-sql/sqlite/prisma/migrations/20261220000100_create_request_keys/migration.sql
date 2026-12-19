-- CreateTable
CREATE TABLE "request_keys" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "request_hash" TEXT NOT NULL,
    "status_code" INTEGER,
    "answer_json" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "request_keys_expires_at_idx" ON "request_keys"("expires_at");
