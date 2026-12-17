import { LightningElement,api,track,wire } from 'lwc';
import getShipmentRecords from '@salesforce/apex/shipmentCustomListViewController.getShipmentRecords';
export default class ShipmentCustomListView extends LightningElement {
@track allShipments;
@track pageShipments;

    pageSize = 20;
    pageNumber = 1;

connectedCallback() {
   this.fetchShipments(); 
}
fetchShipments()
{
    getShipmentRecords().then(shipList=>{
        console.log('result :'+JSON.stringify(shipList[0]));
    }).catch(error=>{
        console.log('error :'+JSON.stringify(error));
    })
}

}