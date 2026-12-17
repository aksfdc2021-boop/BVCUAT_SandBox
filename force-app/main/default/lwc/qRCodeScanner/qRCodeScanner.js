import { LightningElement, api } from 'lwc';
import { getBarcodeScanner } from 'lightning/mobileCapabilities';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class Qr_CodeScanner extends LightningElement {

    @api pickupid;

    isLoading = false;
    DecryptedData = {};
    scanner;
    scannedValue;
    error;

    // Entry point from Aura
    @api startScanningFromAura() {
        this.startScanning();
    }

    // =========================================================
    // ANDROID + GST INVOICE QR OPTIMIZED SCANNER
    // =========================================================
    async startScanning() {

        this.scanner = getBarcodeScanner();
        this.error = null;
        this.isLoading = true;

        if (!this.scanner || !this.scanner.isAvailable()) {
            this.showToast('Error', 'QR Scanner not supported on this device', 'error');
            this.isLoading = false;
            return;
        }

        try {

            // Small delay → VERY IMPORTANT for Android camera focus
            await new Promise(resolve => setTimeout(resolve, 500));

            // =========================================================
            // Salesforce MODERN scan() API
            // =========================================================
            const results = await this.scanner.scan({

                // FULL SCREEN for maximum QR coverage
                scannerSize: 'FULLSCREEN',

                // GST / IRN QR requires HIGH zoom
                // 4.0 works best on printed invoices
                initialZoomFactor: 4.0,

                // Single QR only
                enableMultiScan: false,
                enableBulkScan: false,

                // User help controls
                enableActionButtons: true,
                enableFlashlight: true,   // Works on Android back camera

                // QR only
                barcodeTypes: ['qr'],

                instructionText: 'Align GST Invoice QR inside the frame',
                successText: 'QR Scanned Successfully'
            });

            // scan() ALWAYS returns an array
            if (!results || results.length === 0 || !results[0].value) {
                throw new Error('No QR value detected');
            }

            this.scannedValue = results[0].value;

            // =========================================================
            // 🔒 EXISTING BUSINESS LOGIC (UNCHANGED)
            // =========================================================

            const jwtParts = this.scannedValue.split('.');
            if (jwtParts.length !== 3) {
                this.showToast('Error', 'Invalid QR / JWT format', 'error');
                return;
            }

            const payload = jwtParts[1];
            const decodedPayload = atob(
                payload.replace(/-/g, '+').replace(/_/g, '/')
            );

            const decodedPayloadJson = JSON.parse(decodedPayload);

            if (decodedPayloadJson.data) {
                decodedPayloadJson.data = decodedPayloadJson.data.replace(/^ey/, '');
            }

            this.DecryptedData = decodedPayloadJson.data;

            const data = JSON.parse(decodedPayloadJson.data);

            const SellerGstin = data.SellerGstin;
            const BuyerGstin = data.BuyerGstin;
            const DocNo = data.DocNo;
            const DocDt = data.DocDt;
            const TotInvVal = data.TotInvVal;
            const ItemCnt = data.ItemCnt;
            const MainHsnCode = data.MainHsnCode;
            const IrnDt = data.IrnDt;

            // Dispatch existing event (NO CHANGE)
            this.dispatchEvent(
                new CustomEvent('sendqrcodescannerdatas', {
                    detail: {
                        SellerGstin,
                        BuyerGstin,
                        DocNo,
                        DocDt,
                        TotInvVal,
                        ItemCnt,
                        MainHsnCode,
                        IrnDt
                    }
                })
            );

        } catch (err) {

            // =========================================================
            // Proper cancel handling (Android Back / Close)
            // =========================================================
            if (
                err?.code === 'userDismissedScanner' ||
                err?.code === 'USER_DISMISSED_SCANNER'
            ) {
                console.log('Scanner dismissed by user');
            } else {
                this.showToast(
                    'Scan Failed',
                    'Please hold steady and ensure QR is clear and well-lit',
                    'warning'
                );
                console.error(err);
            }

        } finally {

            // ALWAYS release camera resources
            this.scanner.dismiss();
            this.isLoading = false;
        }
    }

    // Utility Toast
    showToast(title, message, variant) {
        this.dispatchEvent(
            new ShowToastEvent({
                title,
                message,
                variant
            })
        );
    }
}