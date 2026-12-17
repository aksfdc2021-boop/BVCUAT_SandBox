import { LightningElement, track, wire } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex'
import FORM_FACTOR from '@salesforce/client/formFactor';
import getAcceptedDeliveries from "@salesforce/apex/TMS_DeliveryListView.getAcceptedDeliveries";


export default class AcceptDeliveryMain extends NavigationMixin(LightningElement) {
@track isLoading=false;
@track showMain = true;
@track showsub1 = false;
rows = []; 
allselectedDeliveries;
@track selectedDeliveries;




connectedCallback() {
    console.log('00000000000');
    console.log('FORM_FACTOR :'+FORM_FACTOR);
     console.log('changed - 66');

     if(FORM_FACTOR=='Large')
     {
         console.log('Large');
     }
     if(FORM_FACTOR=='Small')
     {
         console.log('Small');
     } 

    getAcceptedDeliveries().then(res=>{
        if(res!=null)
        {
            this.groupDeliverisByAddress(res);
        }
    }).then(err=>{

    });
}

showMainFunction(event)
{
    this.showsub1 =false;
    this.showMain = true;
}
groupDeliverisByAddress(deliveries) {
            const grouped = {};
        console.log('27 inside groupDeliverisByAddress');
        deliveries.forEach(del => {
                    console.log('del :'+JSON.stringify(del));
                    if(del.Address__c!=null)
                    {
                        const addressName = del.Address__r.Name; 
                        const newRow = {
                            addressName: addressName,
                            count: 0,
                            delList: [],
                            deliveryAdddressStop : del.Delivery_Address_Stop__r.Name
                        };

                        // Correct way to log object
                        console.log('40 newRow:', JSON.stringify(newRow));
                        if(this.rows.length==0)
                        {
                            console.log('43 rows :'+JSON.stringify(this.rows));
                            let delList = newRow.delList;
                            delList.push(del);
                            newRow.delList = delList;
                            console.log('47 delList :'+JSON.stringify(delList));
                            this.rows = [...this.rows, newRow];
                            
                        }
                        else{
                            console.log('52222 addressName :'+addressName);
                            console.log('52222 All rows :'+JSON.stringify(this.rows));
                            let foundRow = this.rows.find(r => r.addressName === addressName);
                            
                               console.log('55 foundRow :'+JSON.stringify(foundRow));
                               if(foundRow!=null)
                               {
                                    foundRow.delList.push(del);
                               }
                               else{
                                    let delList = newRow.delList;
                                    delList.push(del);
                                    newRow.delList = delList;
                                    this.rows = [...this.rows, newRow];
                               }                               
                        }
                        console.log('499999 All rows :'+JSON.stringify(this.rows));
                    }
                    
                });

        // Reassign for reactivity
        this.deliveriesByAddress = grouped;
         console.log('41 this.rows :'+JSON.stringify(this.rows));
         for(let i=0;i<this.rows.length;i++)
         {
            console.log('Address addressName :'+this.rows[i].addressName);
            console.log('Address delList.length :'+this.rows[i].delList.length);
            this.rows[i].count = this.rows[i].delList.length;
            console.log('Address count:'+this.rows[i].count);
         }
        this.allrows = this.rows;
         
}
maskMobile(mobile) {
    if (!mobile) return '';

    const digits = mobile.toString().replace(/\D/g, '');
    if (digits.length <= 4) return digits;

    return 'XXXXXX' + digits.slice(-4);
}
selectedAddressonClick(event)
{
    this.handleNext();

    const selectedAddress = event.currentTarget.dataset.id;
    console.log('Slected selectedAddress', selectedAddress);
    this.selectedAddress = selectedAddress;
    let foundRow = this.rows.find(r => r.addressName === selectedAddress);
    this.selectedDeliveries = foundRow.delList.map(row => {
    return {
        ...row,
        maskedContact: this.maskMobile(row.Consignee_Contact__c)
    };
});

    console.log('36 delList :'+JSON.stringify(this.selectedDeliveries));
    this.showMain = false;
    this.showsub1=true;

    this.selectedDeliveries.forEach(row => {
    console.log('Each Name:'+row.Name);
    console.log('Owner Name:'+row.Owner.Name);
    console.log('Shipper_Contact__c:'+row.Shipper_Contact__c);
    console.log('Shipper_Email__c:'+row.Shipper_Email__c);
    console.log('Each row.Delivery_Lines__r:'+JSON.stringify(row.Delivery_Lines__r));
    let lines = row.Delivery_Lines__r;
    console.log('Each lines:'+JSON.stringify(lines));
    console.log('Each Name:'+lines.length);
    row.ItemCount = lines.length;
    if(lines.length>0)
    {
        if(lines[0].Shipment__c!=null)
        {
            let name = lines[0].Shipment__r.Shipper_Name_TMS__r.Name;
            row.SelecteAddress = name;
            console.log('705 :'+name);
        } 
        let AccountNames = [];
        let UniqueAccountNames='';
        let i=1;
        lines.forEach(line => {
            console.log('710 :'+line.Shipment__c);
            if(line.Shipment__c!=null)
            { 
                if (!AccountNames.includes(line.Shipment__r.Shipper_Name_TMS__r.Name)) 
                {
                    AccountNames.push('Shipper '+i+': '+line.Shipment__r.Shipper_Name_TMS__r.Name);
                    i++;
                }
            }                   
        }); 
        UniqueAccountNames = AccountNames.join('; ');   
        row.UniqueAccountNames = UniqueAccountNames;   
    }
    let shipAdd = row.Shipper_Address__r;      
    console.log('103 ===>>>>> Each Row :'+JSON.stringify(row));
});
    this.allselectedDeliveries = this.selectedDeliveries;
}
handleSearch(event) {

        let searchKey = event.target.value.toLowerCase();
        this.rows = this.allrows.filter(row =>
            row.addressName &&
            row.addressName.toLowerCase().includes(searchKey)
        );
    }
}