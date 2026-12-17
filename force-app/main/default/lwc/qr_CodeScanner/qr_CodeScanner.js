import { LightningElement, api } from 'lwc';
import { getBarcodeScanner } from 'lightning/mobileCapabilities';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class Qr_CodeScanner extends LightningElement {

    @api pickupid;

    isLoading = false;
    scanner;
    scannedValue;
    error;
    DecryptedData = {};

    @api
    startScanningFromAura() {
        this.startScanning();
    }

    startScanning() {
        this.scanner = getBarcodeScanner();
        this.error = null;
        this.isLoading = true;

        if (!this.scanner || !this.scanner.isAvailable()) {
            this.showToast('Error', 'QR Scanner not supported on this device', 'error');
            this.isLoading = false;
            return;
        }

        // Small delay to allow camera autofocus
        setTimeout(() => {
            this.scanner.beginCapture({
                instructionText: 'Scan QR Code',
                successText: 'Scan successful',
                showSuccessCheckMark: true,
                initialZoomFactor: 1.5, // Better for small QR
                enableMultiScan: true,  // Improves detection engine
                enableFlashlight: true,
                enableActionButtons: true
            })
            .then(result => {

                if (!result || !result.value) {
                    this.showToast('Error', 'Invalid scan result', 'error');
                    return;
                }

                this.scannedValue = result.value;
                this.processScannedData(this.scannedValue);

                // Close scanner after successful scan
                this.closeScanner();

            })
            .catch(err => {
                this.showToast('Error', err?.message || 'Scanner error', 'error');
                this.closeScanner();
            });

        }, 200); // autofocus delay
    }

    processScannedData(value) {

        try {

            const jwtParts = value.split('.');

            if (jwtParts.length !== 3) {
                throw new Error('Invalid QR format');
            }

            const payload = jwtParts[1];
            const decodedPayload = this.base64UrlDecode(payload);

            let decodedPayloadJson;

            try {
                decodedPayloadJson = JSON.parse(decodedPayload);
            } catch {
                throw new Error('Invalid QR payload');
            }

            if (!decodedPayloadJson.data) {
                throw new Error('QR data missing');
            }

            decodedPayloadJson.data = decodedPayloadJson.data.replace(/^ey/, '');

            let data;

            try {
                data = JSON.parse(decodedPayloadJson.data);
            } catch {
                throw new Error('Invalid invoice data');
            }

            const {
                SellerGstin,
                BuyerGstin,
                DocNo,
                DocDt,
                TotInvVal,
                ItemCnt,
                MainHsnCode,
                IrnDt
            } = data;

            const qrData = {
                SellerGstin,
                BuyerGstin,
                DocNo,
                DocDt,
                TotInvVal,
                ItemCnt,
                MainHsnCode,
                IrnDt
            };

            this.dispatchEvent(
                new CustomEvent('sendqrcodescannerdatas', { detail: qrData })
            );

            this.dispatchEvent(
                new CustomEvent('sendnextqrcodescannerdata', { detail: qrData })
            );

        } catch (err) {

            this.showToast('Error', err.message, 'error');

        }
    }

    base64UrlDecode(str) {

        let base64 = str.replace(/-/g, '+').replace(/_/g, '/');

        while (base64.length % 4 !== 0) {
            base64 += '=';
        }

        return atob(base64);
    }

    closeScanner() {

        try {

            if (this.scanner) {
                this.scanner.endCapture();
            }

        } catch (e) {
            // Ignore scanner close errors
        }

        this.isLoading = false;
    }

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