import { LightningElement,track,api,wire } from 'lwc';
import getUserDetails from '@salesforce/apex/UserHelper.getCuruserDetails';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getPickup from '@salesforce/apex/UserHelper.getPickup';
import updatePickup from '@salesforce/apex/UserHelper.updatePickup';
import FORM_FACTOR from '@salesforce/client/formFactor';
import { RefreshEvent } from 'lightning/refresh';
import updatePickupwithoutOTP from '@salesforce/apex/UserHelper.updatePickupwithoutOTP';

import resendPickupOtp from '@salesforce/apex/UserHelper.resendPickupOtp';

export default class OTP_Pickup extends LightningElement {
    @track currentUserName;
    @track userProfile;
    @api recordId;
    @track currentUserId;
    @track pickupName;
    @track pk_AssignedTo='';
    @track otp;
    @track otpverified;
    @track customerName;
    @track show1=false;
    @track otp_input;
    @track errorshow=false;
    @track pid;
    @track ff=false;
    @track ll=false;

    @track v1=null;
    @track v2=null;
    @track v3=null;
    @track v4=null;
    @track attempts=3;
    @track boxdis=false;
    @track spinnerbox = false;
    @track isOtpRequired = true;

    //Added By Rafi Khan
    @track showResendButton = false;

    @track showResend = false;

    clearOtpFields() {
        this.v1 = '';
        this.v2 = '';
        this.v3 = '';
        this.v4 = '';
    }


handleInput(event) {
        const field = event.target.name;
        const value1 = event.target.value;
        console.log('field :'+field);
        console.log('value1 :'+value1);
        switch(field)
        {
            case "v1": this.v1=value1;break;
            case "v2": this.v2=value1;break;
            case "v3": this.v3=value1;break;
            case "v4": this.v4=value1;break;
        }

        const inputElement = event.target;
        
        const currentIndex = parseInt(inputElement.dataset.index, 10);
        const value = inputElement.value;
        console.log('Value :'+value);
        // Check if the value is a digit
        if (value.length === 1 && /\d/.test(value)) {
            const nextIndex = currentIndex + 1;
            const nextInputElement = this.template.querySelector(`input[data-index="${nextIndex}"]`);

            if (nextInputElement) {
                nextInputElement.focus();
            }
        }
    }

 connectedCallback()
 {   
     console.log('FORM_FACTOR :'+FORM_FACTOR);
     console.log('changed - 66');
     if(FORM_FACTOR=='Large')
     {
         this.ff=true;
         console.log('ff :'+this.ff);
     }
     if(FORM_FACTOR=='Small')
     {
         this.ll=true;
         console.log('ll :'+this.ll);
     }     
     getUserDetails().then(result=>{
         console.log('user name  :'+result.Name);
        this.currentUserName=result.Name;
         console.log('user Profile Name 141 :'+result.Profile.Name);
         this.currentUserId = result.Id;
         console.log('22 currentUserId :'+this.currentUserId);
         this.userProfile=result.Profile.Name;
     }).catch(error=>{
         console.log('Error ;'+error);
     });
     
     getPickup({pid:this.recordId}).then(result=>{
        console.log('Pickup name  :'+result.Name);
        this.pickupName=result.Name;
        console.log('Pickup Assigned To :'+result.Pickup_Assigned_To__c);
        this.pid = result.Id;
        this.otp = result.OTP__c;
        this.customerName = result.Customer__r.Name;
       
        this.isOtpRequired = result.Shipper_Name__r.OTP_Required__c;
        this.show1 = (
            this.currentUserId == result.Pickup_Assigned_To__c &&
            result.Customer_Product_Category__c != 'Hyper local'
        ) ? true : false;
    }).catch(error=>{
        console.log('Error ;'+error);
    });



 }
 closeWindow(event)
 {
    console.log('Inside Close Window');
    updatePickupwithoutOTP({pid:this.pid}).then(result=>{   
        this.show1=false;
        console.log('109 RESULT 11  :'+result);
    }).catch(err=>{

    });

     this.show1=false;
 }

 verify_otp(event)
 {
    this.spinnerbox=true;
     var v1 = this.v1;
     var v2 = this.v2;
     var v3 = this.v3;
     var v4 = this.v4;
     var finalOTP;
     if(v1==null || v2==null || v3==null || v4==null)
     {

     }
     if(v1 != null || v2 != null || v3 != null || v4 != null )
     {
        finalOTP = this.v1 + this.v2 + this.v3 + this.v4;
     }
     console.log('inside verify_otp 7');     
     var otpget = this.otp_input;
     console.log('otp :'+otpget);
     console.log('this.otp :'+this.otp);
     console.log('finalOTP :'+finalOTP);
     if(this.otp==null)
     {
         console.log('null');
     }

    //  if(otpget == this.otp && this.otp!=null)
     if(finalOTP == this.otp && this.otp!=null)
     {
         console.log('123 UPDATING THE PICKUP');
         updatePickup({pid:this.pid}).then(result=>{   
            this.show1=false;
            console.log('RESULT 11  :'+result);

         // updated on 19-12-2023
    console.log('RECORD NAVIGATION');         
    console.log('RECORD ID :'+this.recordId);    
    this.dispatchEvent(new RefreshEvent());  

    console.log('NAVIGATION COMPLETED'); 

    
// UPTO HERE
        const event = new ShowToastEvent({
                title: 'Success!',
                message: 'OTP Verified Successfully.',
                variant: 'success',
            });
            this.dispatchEvent(event);
            this.spinnerbox=false;

         }).catch(error=>{
        console.log('11. pick update error');                     
         });       
     }
     else
     {
        if(this.attempts!=0)
        {
                //this.spinnerbox=false;
                console.log('null');
                this.attempts = this.attempts - 1;
                const event = new ShowToastEvent({
                title: 'Invalid OTP',
                message: 'Number of Attempts left '+this.attempts,
                variant: 'error',
            });
            this.dispatchEvent(event);
            this.spinnerbox=false; 
        }
            if(this.attempts == 0)
                {
                    this.boxdis = true;  
                    this.errorshow=true; 
                    //By Rafi Khan for resend OTP
                    this.showResendButton = true;

                }
                this.v1='';
                this.v2='';
                this.v3='';
                this.v4='';      
      // 
     }
 }
    
    handleResendOtp() {

        this.spinnerbox = true;

        resendPickupOtp({ pid: this.pid })
        .then(result => {
            console.log('OUTPUT result : ',result);
            this.otp = result.newOtp;   // update new OTP from Apex

            this.attempts = 3;
            this.boxdis = false;
            this.errorshow = false;
            this.showResendButton = false;

            this.v1 = '';
            this.v2 = '';
            this.v3 = '';
            this.v4 = '';

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'OTP Sent',
                    message: 'New OTP has been sent successfully.',
                    variant: 'success'
                })
            );

            this.spinnerbox = false;

        })
        .catch(error => {
            this.spinnerbox = false;
            console.error(error);
        });
    }
    

}