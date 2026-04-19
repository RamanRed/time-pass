import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PHIEncryption } from "../phi-encryption.js";

describe("PHIEncryption Service", () => {
    it("should encrypt and decrypt a string successfully", () => {
        const originalText = "1234-5678-9012";

        // Encrypt
        const encrypted = PHIEncryption.encrypt(originalText);
        assert.notEqual(encrypted, null);
        assert.notEqual(encrypted, originalText);
        assert.ok(encrypted!.includes(":")); // Should contain IV separator

        // Decrypt
        const decrypted = PHIEncryption.decrypt(encrypted!);
        assert.equal(decrypted, originalText);
    });

    it("should handle null and undefined gracefully", () => {
        assert.equal(PHIEncryption.encrypt(null), null);
        assert.equal(PHIEncryption.encrypt(undefined), null);

        assert.equal(PHIEncryption.decrypt(null), null);
        assert.equal(PHIEncryption.decrypt(undefined), null);
    });

    it("should return the hash of an identifier deterministically", () => {
        const hash1 = PHIEncryption.hashIdentifier("1234");
        const hash2 = PHIEncryption.hashIdentifier("1234");
        const hash3 = PHIEncryption.hashIdentifier("4321");

        assert.equal(hash1, hash2);
        assert.notEqual(hash1, hash3);
    });

    it("should return original text during decryption if it was not encrypted properly", () => {
        // Helpful behavior when migrating data that hasn't been encrypted yet
        const plainText = "not-encrypted-string";
        const result = PHIEncryption.decrypt(plainText);
        assert.equal(result, plainText);
    });
});
