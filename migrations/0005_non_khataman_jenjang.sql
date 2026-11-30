-- Optional jenjang for existing and future Non-Khataman santri. No existing row or payment is modified.
ALTER TABLE non_khataman_santri ADD COLUMN jenjang TEXT CHECK (jenjang IN ('ULA', 'WUSTHO') OR jenjang IS NULL);
