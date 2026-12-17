import { LightningElement ,track } from 'lwc';
import getTrackingInfo from '@salesforce/apex/IndigoAWBTrackingController.getTrackingInfo';

export default class TrackIndigoAWB extends LightningElement {

    awbNumber = '';
    @track responseData = '';
    isLoading = false;

    handleChange(event) {
        this.awbNumber = event.target.value;
    }

    handleSearch() {
        this.isLoading = true;
        getTrackingInfo({ awbNumber: this.awbNumber })
            .then(result => {
                this.responseData = result;
            })
            .catch(error => {
                this.responseData = 'Error: ' + JSON.stringify(error);
            })
            .finally(() => {
                this.isLoading = false;
            });
    }
}