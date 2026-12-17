import { LightningElement, track,api } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import saveSates from "@salesforce/apex/StateSelectionHelper.saveSates";
import getUserDetails from "@salesforce/apex/StateSelectionHelper.getUserDetails";
import getStateAccess from "@salesforce/apex/StateSelectionHelper.getStateAccess";

export default class StateSelection extends LightningElement {
    @track selectedStates = [];
    @track currentUser;
    @track showWindow=false;
    @track states1 = [
	    { id: 1, name:  'NONE', isChecked: false },
        { id: 2, name:  'Jammu And Kashmir', isChecked: false },
        { id: 3, name:  'Himachal Pradesh', isChecked: false },
        { id: 4, name:  'Punjab', isChecked: false },
        { id: 5, name:  'Chandigarh', isChecked: false },
        { id: 6, name:  'Uttarakhand', isChecked: false },
        { id: 7, name:  'Delhi', isChecked: false },
        { id: 8, name:  'Rajasthan', isChecked: false },
        { id: 9, name:  'Uttar Pradesh', isChecked: false },
        { id: 10, name:  'Bihar', isChecked: false },
        { id: 11, name:  'Sikkim', isChecked: false },
        { id: 12, name:  'Arunachal Pradesh', isChecked: false },
        { id: 13, name:  'Nagaland', isChecked: false },
        { id: 14, name:  'Manipur', isChecked: false },
        { id: 15, name:  'Mizoram', isChecked: false },
        { id: 16, name:  'Tripura', isChecked: false },
        { id: 17, name:  'Meghalaya', isChecked: false },
        { id: 18, name:  'Assam', isChecked: false },
        { id: 19, name:  'West Bengal', isChecked: false },
        { id: 20, name:  'Jharkhand', isChecked: false },
        { id: 21, name:  'Orissa', isChecked: false },
        { id: 22, name:  'Chhattisgarh', isChecked: false },
        { id: 23, name:  'Madhya Pradesh', isChecked: false },
        { id: 24, name:  'Gujarat', isChecked: false },
        { id: 25, name:  'Daman And Diu', isChecked: false },
        { id: 26, name:  'Dadra And Nagar Have', isChecked: false },
        { id: 27, name:  'Maharashtra', isChecked: false },
        { id: 28, name:  'Karnataka', isChecked: false },
        { id: 29, name:  'Goa', isChecked: false },
        { id: 30, name:  'Lakshadweep', isChecked: false },
        { id: 31, name:  'Kerala', isChecked: false },
        { id: 32, name:  'Tamilnadu', isChecked: false },
        { id: 33, name:  'Andaman And Nicobar', isChecked: false },
        { id: 34, name:  'Telangana', isChecked: false },
        { id: 35, name:  'Andhra Pradesh', isChecked: false },
        { id: 36, name:  'Puducherry', isChecked: false }
    ];
    connectedCallback()
    {
        console.log('Connected Callback Method');
        getUserDetails().then(res=>{
            console.log('Result :'+res.Profile.Name);
            this.showWindow = (res.Profile.Name=='System Administrator' || res.Profile.Name=='Operations Admin')?true:false;
            this.currentUser = res;
            getStateAccess().then(result=>{
                if(result!=null)
                {
                    console.log('98 Result Selected_Sates__c :'+result.Selected_Sates__c);  
                    const resultArray = result.Selected_Sates__c.split(';');  
                    for (const state of this.states1) {                        
                        if (resultArray.includes(state.name)) {
                            state.isChecked=true;
                            this.selectedStates = [...this.selectedStates, state.name];
                        }
                    }
                }                            
            }).catch(err=>{

            });
        }).catch(err=>{

        });
    }
    handleStateSelection(event) {
   // const state = event.target.value;
    const state = event.target.label;
    const isChecked = event.target.checked;
    console.log('state :'+state);
    console.log('isChecked :'+isChecked);
    if (state === 'NONE') {
        if (isChecked && this.selectedStates.length > 0) {
            // Prevent selecting "NONE" if other states are already selected
            this.showInfoToast('Error', '"NONE" cannot be selected when other states are selected.', 'error', 'dismissable');
            event.target.checked = false; // Uncheck "NONE"
        } else if (isChecked) {
            // Clear other selections and allow "NONE"
            this.selectedStates = ['NONE'];
            this.disableOtherStates();
        } else {
            // Allow unchecking "NONE"
            this.selectedStates = [];
        }
    } else {
        if (this.selectedStates.includes('NONE')) {
            // Prevent selecting other states if "NONE" is already selected
            this.showInfoToast('Error', 'Cannot select other states when "NONE" is selected.', 'error', 'dismissable');
            event.target.checked = false; // Uncheck the state
        } else {
            // Add or remove state from the selectedStates list
            if (isChecked) {
                this.selectedStates = [...this.selectedStates, state];
            } else {
                this.selectedStates = this.selectedStates.filter(
                    selectedState => selectedState !== state
                );
            }
        }
    }
}
disableOtherStates() {
    // Find all checkboxes in the DOM
    const checkboxes = this.template.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
        if (checkbox.value !== 'NONE') {
            checkbox.checked = false;
        }
    });
}

    saveChanges()
    {
        console.log('67 sendMail');
        console.log('68 sendMail this.selectedStates :'+this.selectedStates);
        console.log('69 sendMail this.selectedStates.length :'+this.selectedStates.length);
        if(this.selectedStates.length>0)
        {
            console.log('72 sendMail');            
            saveSates({statesList:this.selectedStates}).then(res=>{
                console.log('74 Result :'+res);
                this.selectedStates=[];
                this.showInfoToast('Information',res,'success','dismissable');
                //window.location.reload();
            }).catch(err=>{
                console.log('76 err'+err); 
            });
            console.log('78 sendMail');              
        }
        else{
            console.log('82 sendMail'); 
            this.showInfoToast('Error','Select atleast 1 State','error','dismissable');
            
        }
        
    }

        showInfoToast(title,msg,variant,mode) {
        const evt = new ShowToastEvent({
            title: title,
            message: msg,
            variant: variant,
            mode: mode
        });
        this.dispatchEvent(evt);
    }
}