import { LightningElement, track, wire } from 'lwc';
import isUserAllowed from '@salesforce/apex/IEShipController.isUserAllowed';

/*
import getShippers from '@salesforce/apex/IEShipController.getShippers';
import getConsignees from '@salesforce/apex/IEShipController.getConsignees';
import getBilling from '@salesforce/apex/IEShipController.getBilling';
import getPorts from '@salesforce/apex/IEShipController.getPorts';
import saveShipment from '@salesforce/apex/IEShipController.saveShipment';
*/

export default class IeShipCreateForm extends LightningElement {

@track shipment = {};
@track charges = [];
@track financial = { total:0 };
@track isAllowed = false;

today = new Date().toISOString().split('T')[0];

portName = '';

partnerOptions = [{label:'FedEx',value:'FedEx'},{label:'DHL',value:'DHL'}];
insuranceOptions = [{label:'Customer',value:'Customer'},{label:'BVC',value:'BVC'}];
printOptions = [{label:'P',value:'P'},{label:'N',value:'N'}];

brOptions=[{label:'BKC',value:'BKC'}];
originOptions=[{label:'BOM',value:'BOM'}];
serviceOptions=[{label:'BVCI',value:'BVCI'}];

shipperOptions=[];
consigneeOptions=[];
billingOptions=[];
portOptions=[];

@wire(isUserAllowed)
    wiredAccess({ data }) {
        if(data){
            this.isAllowed = true;
        }
        
    }
/*
@wire(getShippers) wiredS({data}){ if(data) this.shipperOptions=data.map(s=>({label:s.Name,value:s.Id})) }
@wire(getConsignees) wiredC({data}){ if(data) this.consigneeOptions=data.map(c=>({label:c.Name,value:c.Id})) }
@wire(getBilling) wiredB({data}){ if(data) this.billingOptions=data.map(b=>({label:b.Name,value:b.Id})) }
*/
handleChange(e){
this.shipment[e.target.dataset.field]=e.detail.value;
}
/*
handlePartner(e){
getPorts({partner:e.detail.value})
.then(res=>{
this.portOptions=res.map(p=>({label:p.Name,value:p.Id}));
});
}

handlePortChange(e){
this.shipment.Port__c=e.detail.value;
let selected=this.portOptions.find(p=>p.value===e.detail.value);
this.portName=selected?.label;
}
*/
addCharge(){
this.charges=[...this.charges,{id:Date.now(),code:'',desc:'',amount:0}];
}

deleteCharge(e){
this.charges=this.charges.filter(c=>c.id!=e.target.dataset.id);
this.calculate();
}

handleCharge(e){
let id=e.target.dataset.id;
let field=e.target.label.toLowerCase();
this.charges=this.charges.map(c=>{
if(c.id==id) c.amount=e.detail.value;
return c;
});
this.calculate();
}

calculate(){
let total=0;
this.charges.forEach(c=> total+=Number(c.amount||0));
this.financial.total=total;
}
/*
save(){
saveShipment({s:this.shipment,charges:this.charges})
.then(()=> alert('Saved'));
}
*/
saveDraft(){}

}