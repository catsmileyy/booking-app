export declare class CheckoutScansService {
    private readonly sessions;
    create(ownerId: number): {
        token: `${string}-${string}-${string}-${string}-${string}`;
        expiresAt: string;
    };
    getStatus(token: string, ownerId: number): {
        readonly status: "pending" | "scanned";
        readonly expiresAt: string;
    };
    markScanned(token: string): {
        status: "scanned";
        expiresAt: string;
    };
    private getSession;
    private removeExpiredSessions;
}
