export type LoginOtpResponse = {
    userName: string;
    isTwoFactorEnabled: boolean;
    tokenProvider: "Email" | "Phone"
}