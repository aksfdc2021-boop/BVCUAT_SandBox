import { LightningElement } from 'lwc';
import { getBarcodeScanner } from 'lightning/mobileCapabilities';

export default class TmsLinehaulSecureBagScanner extends LightningElement {

    barcodeScanner;

    connectedCallback() {
        this.barcodeScanner = getBarcodeScanner();
        console.log('Scanner initialized:', this.barcodeScanner);
    }

    handleScan() {

        alert('CLICK WORKED');

        if (!this.barcodeScanner || !this.barcodeScanner.isAvailable()) {
            alert('Scanner NOT available');
            return;
        }

        this.barcodeScanner
            .scan() // ✅ FIXED (no options)
            .then((result) => {

                console.log('Scan result:', result);

                const value = result?.value;

                if(!value){
                    alert('Invalid scan');
                    return;
                }

                this.dispatchEvent(new CustomEvent('scan', {
                    detail: value,
                    bubbles: true,
                    composed: true
                }));

            })
            .catch((error) => {
                console.error('Scan error:', error);
            })
            .finally(() => {
                this.barcodeScanner.dismiss(); // ✅ keep this
            });
    }
}