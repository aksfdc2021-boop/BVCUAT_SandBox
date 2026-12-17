import { LightningElement,track,wire,api } from 'lwc';
import getShipments from "@salesforce/apex/ShipmentsListView.getShipments";
import getSelectedShips from "@salesforce/apex/ShipmentsListView.getSelectedShips";
// import getSH from "@salesforce/apex/ShipmentsListView.getSH";
import { NavigationMixin } from 'lightning/navigation';

//Added By Rafi Khan
import {ShowToastEvent} from 'lightning/platformShowToastEvent';
import sendEmails from "@salesforce/apex/ShipmentsListView.sendEmails";
//upto here

export default class ShipmentsListView extends NavigationMixin(LightningElement) 
{
		@api p1;
		
@api recordId;
@track shipList;
@track searchtext;
@track selectedShiIdToEdit;
@track ShipmentTemp=false;
@track showSb=false;
@track showShip=false;

@track pickupId;
@track Ship
@track SingleSh;
@track isLoad = false;

connectedCallback() {
    console.log('Inside Connected Callback');
    console.log('RecordId :',this.recordId);
    this.getAllShipments();
}
handleDataFromLWC(event)
{
    this.showSb = event.data;;

}
recordPageUrl;
addSB(event)
{
    console.log('inside AddSB');
    this.ShipmentTemp = false;
    this.showShip = false;
    this.showSb=true;
    console.log('this.showSb :'+this.showSb);
}
closeWindow()
{
    this.showSb=false;
    this.showShip=true;
    this.getAllShipments();
}

closeModal(event)
{
    this.ShipmentTemp = false;
}
handleSelect(event)
{
    console.log('Inside the HandleSelect Event')
    let id1 = event.currentTarget.dataset.id;    
    console.log('Selected Shipment :'+id1);
    //let Name = event.currentTarget.dataset.name;
   // console.log('Shipment name'+Name);
    this.selectedShiIdToEdit = id1;
    //this.ShipmentTemp=true;
    /*
    getSH({ shipId :this.selectedShiIdToEdit}).then(result=>{
        this.SingleSh = result;
    }).catch(error=>{

    });
    */
    console.log('this.ShipmentTemp :'+this.ShipmentTemp);

        // Generate a URL to a User record page
        
         this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.selectedShiIdToEdit,
                objectApiName: 'Shipment__c',
                actionName: 'view'
            }
        }); 
console.log(' After End');
}

handleSubmit(event)
{
    this.ShipmentTemp=false;
}

getAllShipments()
{
    getShipments({
        PickId:this.recordId
    }).then(result=>{
        this.shipList = result;
        this.showShip = true;
        this.showSb=false;
        console.log('Got Shipments');
        console.log(JSON.stringify(result));
    }).catch(error=>{

    })
}
textChange(event)
{
    console.log('inside textChange function');
    var searchText = event.detail.value;
    console.log('Search text :',searchText);
    getSelectedShips({
        PickId:this.recordId,
        sText:searchText
    }).then(result=>{
        this.shipList = result;
        this.showSb=false;
        console.log('Got Selected Shipments Shipments');
        console.log(JSON.stringify(result));
    }).catch(error=>{

    })


}
		
		//Code added by Rafi Khan
		handleCheckboxChange(event) {
        const recordId = event.currentTarget.dataset.id;   
				const checked = event.target.checked;
				const updatedShipList = this.shipList.map(item => (item.Id === recordId ? { ...item, selected: checked } : item));
				this.shipList = updatedShipList;
				
    }
		
		sendEmail(event) {
				this.isLoad = true;
        const selectedRows = this.shipList.filter(item => item.selected);
				if(selectedRows.length>0){
				
				sendEmails({
						recId: this.recordId,
						selectedRows: selectedRows 
				}).then(result=>{
						this.isLoad = false;
						this.showToast('Success ','Email Sent Successfully.','success');
						
						const updatedShipList = this.shipList.map(item => ({ ...item, selected: false }));
            this.shipList = updatedShipList;
						
				}).catch(error=>{
						this.isLoad = false;
						this.showToast('Error ','Add Shipper Email','error');
						
						const updatedShipList = this.shipList.map(item => ({ ...item, selected: false }));
            this.shipList = updatedShipList;
						
				});
				} else {
						this.isLoad = false;
						this.showToast('Error ','Please select at least one shipment to send email','error');
				}
				
    }
		
		showToast(title, message, variant) {
				const evt = new ShowToastEvent({
						title: title,
						message: message,
						variant: variant,
				});
				this.dispatchEvent(evt);
		}
		//Code Added upto here

}