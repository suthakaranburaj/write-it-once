-- CreateTable
CREATE TABLE "request_keys" (
    "key" VARCHAR(100) NOT NULL,
    "request_hash" CHAR(64) NOT NULL,
    "status_code" INTEGER,
    "answer_json" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "request_keys_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "request_keys_expires_at_idx" ON "request_keys"("expires_at");
