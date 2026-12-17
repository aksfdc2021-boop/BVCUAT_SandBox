import { LightningElement ,api} from 'lwc';

export default class HawbPrint extends LightningElement {

  @api recordId;

    printType = 'N'; // default

    options = [
        { label: 'Normal', value: 'N' },
        { label: 'Normal with T&C', value: 'T' }
    ];

    handleChange(event) {
        this.printType = event.detail.value;
    }

    handlePrint() {
        const url = '/apex/BVC_HAWB_Document_VF?id=' 
                    + this.recordId 
                    + '&type=' 
                    + this.printType;

         window.location.href = url;  
    }

}