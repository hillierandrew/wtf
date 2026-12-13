declare module "qrcode" {
  const QRCode: {
    toDataURL(text: string, options?: Record<string, unknown>): Promise<string>;
    create(text: string, options?: Record<string, unknown>): { version: number; modules: { size: number; data: Uint8Array } };
  };
  export default QRCode;
}
