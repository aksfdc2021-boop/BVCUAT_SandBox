import { LightningElement,track,api } from 'lwc';
import BVC_New_Doc from '@salesforce/resourceUrl/BVC_New_Doc';
import getShipment from "@salesforce/apex/GenerateLabelController.getShipment"; 
import { CloseActionScreenEvent } from 'lightning/actions';
export default class PrintLable extends LightningElement {
BVC_New_Doc = BVC_New_Doc;
@track showTable=false;
@api recordId;
@track shp;
@track totalLength=0;
@track tabeSpace=false;

allrefs1; allrefs2=''; allrefs3; allrefs4; allrefs5; allrefs6; allrefs7; allrefs8; allrefs9; allrefs10; allrefs11; allrefs12;
allProdDesc1; allProdDesc2; allProdDesc3; allProdDesc4; allProdDesc5; allProdDesc6; allProdDesc7; allProdDesc8; allProdDesc9; allProdDesc10; allProdDesc11; allProdDesc12;
allvalues1; allvalues2; allvalues3; allvalues4; allvalues5; allvalues6; allvalues7; allvalues8; allvalues9; allvalues10; allvalues11; allvalues12;
allNetWeight1; allNetWeight2; allNetWeight3; allNetWeight4; allNetWeight5; allNetWeight6; allNetWeight7; allNetWeight8; allNetWeight9; allNetWeight10; allNetWeight11; allNetWeight12;
allBags1; allBags2; allBags3; allBags4; allBags5; allBags6; allBags7;  allBags8; allBags9; allBags10; allBags11; allBags12;

myData = {
        1: "SHIPPER COPY",
        2: "ORIGIN HUB COPY",
        3: "DESTINATION HUB COPY",
        4 : "CONSIGNEE COPY"
    };
get keyValueList() {
    return Object.keys(this.myData).map(key => {
        return { key: key, value: this.myData[key] };
    });
}
connectedCallback() {
    console.log('30 rec Id :'+this.recordId);
    let idList = [];
    idList.push(this.recordId);
    getShipment({idList : idList}).then(res=>{
       // console.log('12 res :'+JSON.stringify(res));
        let ShipmentRecord =res;
        this.shp = res;
        console.log('17 this.ShipmentRecord :'+JSON.stringify(ShipmentRecord));
        if(ShipmentRecord)
        {
                if(ShipmentRecord.Reference_1__c!=null){this.prepareallrefs(ShipmentRecord.Reference_1__c);} 
                // if(ShipmentRecord.Product_Description__c!=null){this.prepareallProdDesc(ShipmentRecord.Product_Description__c);}
                if(ShipmentRecord.Multi_Product_Description__c!=null){this.prepareallProdDesc(ShipmentRecord.Multi_Product_Description__c);} 
                if(ShipmentRecord.Secure_Bags__c!=null){this.prepareallBags(ShipmentRecord.Secure_Bags__c);}
                if(ShipmentRecord.Multi_Net_Weight__c!=null){this.prepareallNetWeight(ShipmentRecord.Multi_Net_Weight__c);} 
                if(ShipmentRecord.Multi_Invoice_Value__c!=null){this.prepareallvalues(ShipmentRecord.Multi_Invoice_Value__c);} 
            this.showTable=true;
            console.log('46 :'+this.showTable);
            this.prepareAddresses(ShipmentRecord); console.log('47 :'+this.showTable);
        }
        
    }).catch(err=>{
        console.log('15 err :'+JSON.stringify(err));
    });
    
}
prepareAddresses(shp)
{
    console.log('57 prepareAddresses:');
    let Bill2Add ='';
    if(shp.Billing_Account__c!=null)
    {
        Bill2Add = Bill2Add+' '+shp.Billing_Account__r.Name;
    }	
    if(shp.Billing_Address__c!=null)
    {	
    Bill2Add = Bill2Add+' '+shp.Billing_Address__r.ADDRESS1__c;			
    Bill2Add = Bill2Add+' '+shp.Billing_Address__r.ADDRESS2__c;			
    Bill2Add = Bill2Add+' '+shp.Billing_Address__r.CITY__c;			
    Bill2Add = Bill2Add+' '+shp.Billing_Address__r.STATE__c;
    Bill2Add = Bill2Add+', Mobile:  ';
        if(shp.Billing_Address__r.MOBILE1__c!=null){
            Bill2Add = Bill2Add+shp.Billing_Address__r.MOBILE1__c;
        }
    }	
    console.log('74 prepareAddresses:');

    let ShipperAdd ='';
    if(shp.Shipper_Name_TMS__c!=null)
    {
    ShipperAdd = ShipperAdd+' '+shp.Shipper_Name_TMS__r.Name;
    }		
    ShipperAdd = ShipperAdd+' '+shp.Origin_Address_Line_1__c;			
    ShipperAdd = ShipperAdd+' '+shp.Origin_Address_Line_2__c;			
    ShipperAdd = ShipperAdd+' '+shp.Origin_Address_City__c;			
    ShipperAdd = ShipperAdd+' '+shp.Origin_Address_State__c;
    ShipperAdd = ShipperAdd+' '+shp.Origin_Address_Pincode__c;
    ShipperAdd = ShipperAdd+', Mobile:  ';
    if(shp.Sender_Name__c!=null)
    {        
        if(shp.Sender_Name__r.MobilePhone!=null){
            ShipperAdd = ShipperAdd+shp.Sender_Name__r.MobilePhone;
        }
    }
console.log('90 prepareAddresses:');

    let conAdd ='';
    if(shp.Consignee_Name_TMS__c!=null)
    {
        conAdd = conAdd+' '+shp.Consignee_Name_TMS__r.Name;
    }		
    conAdd = conAdd+' '+shp.Destination_Address_Line1__c;			
    conAdd = conAdd+' '+shp.Destination_Address_Line_2__c;			
    conAdd = conAdd+' '+shp.Destination_Address_City__c;			
    conAdd = conAdd+' '+shp.Destination_Address_State__c;
    conAdd = conAdd+' '+shp.Destination_Address_Pincode__c;

    conAdd = conAdd+', Mobile:  ';
    if(shp.Reciever_Name__c!=null)
    {        
        if(shp.Sender_Name__r.MobilePhone!=null){
            conAdd = conAdd+shp.Reciever_Name__r.MobilePhone;	
        }
    }
    console.log('106 prepareAddresses:');
    let finalString = Bill2Add+ShipperAdd+conAdd;
    this.totalLength = Bill2Add.length + ShipperAdd.length + conAdd.length;
    console.log('103 finalString length :'+finalString.length);
    console.log('103 Bill2Add length :'+Bill2Add.length);
    console.log('103 ShipperAdd length :'+ShipperAdd.length);
    console.log('103 conAdd length :'+conAdd.length);
    console.log('103 this.totalLength :'+this.totalLength);
    console.log('103 Bill2Add  :'+Bill2Add);
    console.log('103 ShipperAdd  :'+ShipperAdd);
    console.log('103 conAdd  :'+conAdd);
    if(finalString.length<300)
    {
        this.tabeSpace=true;
        console.log('103 129  :');
    }
}
prepareallBags(val)
{
    let allBags = val.split(',');
    console.log('46 allBags:'+allBags);
    for(let i=0;i<allBags.length;i++)
    {
        switch (i) {
            case 0: this.allBags1 = allBags[i];break; case 1: this.allBags2 = allBags[i];break;
            case 2: this.allBags3 = allBags[i];break; case 3: this.allBags4 = allBags[i];break;
            case 4: this.allBags5 = allBags[i];break; case 5: this.allBags6 = allBags[i];break;
            case 6: this.allBags7 = allBags[i];break; case 7: this.allBag8 = allBags[i];break;

            case 8: this.allBags9 = allBags[i];break; case 9: this.allBags10 = allBags[i];break;
            case 10: this.allBags11 = allBags[i];break; case 11: this.allBags12 = allBags[i];break;
        }
    }  
}

prepareallNetWeight(val)
{
    let allNetWeight = val.split(',');
    console.log('61 allNetWeight:'+allNetWeight);
    for(let i=0;i<allNetWeight.length;i++)
    {
        switch (i) {
            case 0: this.allNetWeight1 = allNetWeight[i];break; case 1: this.allNetWeight2 = allNetWeight[i];break;
            case 2: this.allNetWeight3 = allNetWeight[i];break; case 3: this.allNetWeight4 = allNetWeight[i];break;
            case 4: this.allNetWeight5 = allNetWeight[i];break; case 5: this.allNetWeight6 = allNetWeight[i];break;
            case 6: this.allNetWeight7 = allNetWeight[i];break; case 7: this.allNetWeight8 = allNetWeight[i];break;

            case 8: this.allNetWeight9 = allNetWeight[i];break; case 9: this.allNetWeight10 = allNetWeight[i];break;
            case 10: this.allNetWeight11 = allNetWeight[i];break; case 11: this.allNetWeight12 = allNetWeight[i];break;
        }
    }  
}

prepareallvalues(val)
{
    let allvalues = val.split(',');
    console.log('76 allvalues:'+allvalues);
    for(let i=0;i<allvalues.length;i++)
    {
        switch (i) {
            case 0: this.allvalues1 = allvalues[i];break; case 1: this.allvalues2 = allvalues[i];break;
            case 2: this.allvalues3 = allvalues[i];break; case 3: this.allvalues4 = allvalues[i];break;
            case 4: this.allvalues5 = allvalues[i];break; case 5: this.allvalues6 = allvalues[i];break;
            case 6: this.allvalues7 = allvalues[i];break; case 7: this.allvalues8 = allvalues[i];break; 

            case 8: this.allvalues9 = allvalues[i];break; case 9: this.allvalues10 = allvalues[i];break; 
            case 10: this.allvalues11 = allvalues[i];break; case 11: this.allvalues12 = allvalues[i];break; 
        }
    }  
}
prepareallrefs(val)
{
    let allrefs = val.split(',');
    console.log('90 :'+allrefs);
    for(let i=0;i<allrefs.length;i++)
    {
        switch (i) {
            case 0: this.allrefs1 = allrefs[i];break; case 1: this.allrefs2 = allrefs[i];break;
            case 2: this.allrefs3 = allrefs[i];break; case 3: this.allrefs4 = allrefs[i];break;
            case 4: this.allrefs5 = allrefs[i];break; case 5: this.allrefs6 = allrefs[i];break;
            case 6: this.allrefs7 = allrefs[i];break; case 7: this.allrefs8 = allrefs[i];break;

            case 8: this.allrefs9 = allrefs[i];break; case 9: this.allrefs10 = allrefs[i];break;
            case 10: this.allrefs11 = allrefs[i];break; case 11: this.allrefs12 = allrefs[i];break;
        }
    }    
}
prepareallProdDesc(val)
{
    let allProdDesc = val.split(',');
    console.log('104 allProdDesc:'+allProdDesc);
    for(let i=0;i<allProdDesc.length;i++)
    {
        switch (i) {
            case 0: this.allProdDesc1 = allProdDesc[i];break; case 1: this.allProdDesc2 = allProdDesc[i];break;
            case 2: this.allProdDesc3 = allProdDesc[i];break; case 3: this.allProdDesc4 = allProdDesc[i];break;
            case 4: this.allProdDesc5 = allProdDesc[i];break; case 5: this.allProdDesc6 = allProdDesc[i];break;
            case 6: this.allProdDesc7 = allProdDesc[i];break; case 7: this.allProdDesc8 = allProdDesc[i];break;

            case 8: this.allProdDesc9 = allProdDesc[i];break; case 9: this.allProdDesc10 = allProdDesc[i];break;
            case 10: this.allProdDesc11 = allProdDesc[i];break; case 11: this.allProdDesc12 = allProdDesc[i];break;
        }
    }  
}
openPdf() {
let oldTitle = document.title;
document.title = "TMS_ShippingPdfPage.pdf";
window.print();
document.title = oldTitle;
}
}