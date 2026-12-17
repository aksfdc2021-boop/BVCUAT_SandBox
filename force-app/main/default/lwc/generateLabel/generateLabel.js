import { LightningElement,track,api } from 'lwc';
import BVC_New_Doc from '@salesforce/resourceUrl/BVC_Logistics_LOGO';
import shipmentsList from "@salesforce/apex/GenerateLabelController.shipmentsList"; 
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
export default class GenerateLabel extends LightningElement {
BVC_New_Doc = BVC_New_Doc;
@track shipList = [];
@track showRecords = false;
@api shipids;
disableButton = true;

connectedCallback() {
    if(this.shipids.length<=25)
    {
            setTimeout(() => {
            this.disableButton = false;
        }, 3000);
        this.collectShips();
    }
    else
    {
        const event = new ShowToastEvent({
            title: 'Error',
            message: 'Do not allow more than 25 records at a time',
            variant: 'error',
            mode: 'sticky'     // stays on screen until user closes
        });
        this.dispatchEvent(event);
    }
    
}

async collectShips() {
    try {
        console.log('18 shipids: ' + this.shipids.length);
        const res = await shipmentsList({ idList: this.shipids });
       // console.log('16 Res :' + JSON.stringify(res));
        this.shipList = res;
        if(res!=null)
        {
            this.shipList =res;

                const repeat = 4; // how many times each record must repeat

                let expandedShipList = [];

                this.shipList.forEach(ship => {
                    for (let i = 0; i < repeat; i++) {
                        // clone the record to avoid reference issues
                        expandedShipList.push({ ...ship });
                    }
                });
            this.shipList =expandedShipList;
        }


       // console.log('37 this.shipList :' + JSON.stringify(this.shipList));
        this.showRecords = this.shipList.length>0?true:false;
        console.log('25 this.showRecords :'+this.showRecords);
    } catch (error) {
        console.log('Error :' + JSON.stringify(error));
    }
}

    formatDate(dateStr) {
        if (!dateStr) return '';

        const date = new Date(dateStr);

        const day = date.getDate().toString().padStart(2, '0');

        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                            "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = monthNames[date.getMonth()];

        const year = date.getFullYear();

        return `${day}/${month}/${year}`;
    }
    get formattedShipList() {
        console.log('45 this.shipList :' + this.shipList.length);
        if (!this.shipList) return [];
        return this.shipList.map(ship => {
            console.log('45 ship :' + JSON.stringify(ship.Pickup__r));
            let val = ship.Shipment_Date__c!=null?ship.Shipment_Date__c:'';
            return {
                ...ship,
                formattedDate: val
            };
        });
    }

openPdf() {
    // window.print();
    const oldTitle = document.title;
    document.title = 'TMS_ShippingPdfPage';
    console.log('97 document.title :'+document.title);
    window.print();
    document.title = oldTitle;
    console.log('99 document.title :'+document.title);
}
}