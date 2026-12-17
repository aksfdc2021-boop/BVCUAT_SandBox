import { LightningElement, api } from 'lwc';
import makeCall from '@salesforce/apex/DialplanCall.makeCallOut';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
export default class SmartfloCall extends LightningElement {
    @api recordId;

    handleClick() {
        makeCall({ recordId: this.recordId })
            .then(res => {
                if (res && res.toUpperCase().includes('SUCCESS')) {
                    this.showToast('Success', res, 'success');
                } else {
                    this.showToast('Error', res || 'Call failed', 'error');
                }                
            }).catch(error => {
                let message = 'Unknown error';

                if (error.body && error.body.message) {
                    message = error.body.message;
                }

                this.showToast('Error', message, 'error');
            });
    }

    showToast(title, message, variant) {
        const event = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant
        });
        this.dispatchEvent(event);
    }
}