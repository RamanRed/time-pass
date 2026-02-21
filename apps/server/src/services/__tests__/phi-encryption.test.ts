import { describe, it, expect } from "bun:test";
import { PHIEncryption } from "../phi-encryption.js";

describe("PHIEncryption Service", () => {
    it("should encrypt and decrypt a string successfully", () => {
        const originalText = "1234-5678-9012";

        // Encrypt
        const encrypted = PHIEncryption.encrypt(originalText);
        expect(encrypted).not.toBeNull();
        expect(encrypted).not.toBe(originalText);
        expect(encrypted).toContain(":"); // Should contain IV separator

        // Decrypt
        const decrypted = PHIEncryption.decrypt(encrypted);
        expect(decrypted).toBe(originalText);
    });

    it("should handle null and undefined gracefully", () => {
        expect(PHIEncryption.encrypt(null)).toBeNull();
        expect(PHIEncryption.encrypt(undefined)).toBeNull();

        expect(PHIEncryption.decrypt(null)).toBeNull();
        expect(PHIEncryption.decrypt(undefined)).toBeNull();
    });

    it("should return the hash of an identifier deterministically", () => {
        const hash1 = PHIEncryption.hashIdentifier("1234");
        const hash2 = PHIEncryption.hashIdentifier("1234");
        const hash3 = PHIEncryption.hashIdentifier("4321");

        expect(hash1).toBe(hash2);
        expect(hash1).not.toBe(hash3);
    });

    it("should return original text during decryption if it was not encrypted properly", () => {
        // Helpful behavior when migrating data that hasn't been encrypted yet
        const plainText = "not-encrypted-string";
        const result = PHIEncryption.decrypt(plainText);
        expect(result).toBe(plainText);
    });
});
