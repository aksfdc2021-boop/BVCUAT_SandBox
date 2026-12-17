/**
 * @description       : 
 * @author            : Imran
 * @group             : 
 * @last modified on  : 05-11-2023
 * @last modified by  : ChangeMeIn@UserSettingsUnder.SFDoc
 * Modifications Log 
 * Ver   Date         Author                               Modification
 * 1.0   05-11-2023   ChangeMeIn@UserSettingsUnder.SFDoc   Initial Version
**/
({
    doInit : function(component, event, helper) {
        console.log('Do Init Starts');
        //  helper.doInitHelper(component, event, helper);        
        console.log('Do doInitHelper Ends');
        /*
        var today = new Date();	
        
        var tomrorr = new Date(today.getTime()+1000*60*60*24);//today.setDate(today.getDate() + 1);	
        var date = $A.localizationService.formatDate(new Date(), "YYYY-MM-DD");	
        var tommorowdate = ($A.localizationService.formatDate(new Date()+1, "YYYY-MM-DD"));	
        
        component.set('v.currentDate', today.getFullYear()+'-'+(today.getMonth()+1)+'-'+today.getDate());	
        component.set('v.TommorowDate', tomrorr.getFullYear()+'-'+(tomrorr.getMonth()+1)+'-'+tomrorr.getDate());	
       */ 
    },
    
    getBillingAddressNames : function(cmp, evt) { 
        console.log('Its working FINE');
    },
    
  handleAddressChange1 : function(component, event, helper) {

    var addressObj = component.get("v.SelHub1");

    if(!addressObj || !addressObj.val){
        component.set("v.showSlotInfo", false);
        return;
    }

    var action = component.get("c.getPickupSlotInfo");
    action.setParams({
        addressId : addressObj.val
    });

    action.setCallback(this, function(response){
        if(response.getState() === "SUCCESS"){
            var data = response.getReturnValue();

            if(data){

                component.set("v.pickupStartTime", data.startTime);
                component.set("v.pickupEndTime", data.endTime);
                component.set("v.creationLeadTime", data.leadTime);
                component.set("v.pincodeName", data.pincode);
                component.set("v.cityName", data.city);
                component.set("v.zoneName", data.zone);
                component.set("v.allowedTillTime", data.allowedTill);

                component.set(
                    "v.showCutoffWarning",
                    data.isCutoffCrossed === 'true'
                );

                component.set("v.showSlotInfo", true);
            }
        }
    });

    $A.enqueueAction(action);
},
    
  handleAddressChange : function(component, event, helper) {

    var addressId = component.get("v.SelHub1.val");

    // RESET OLD SLOT VALUES
    component.set("v.showSlotInfo", false);
    component.set("v.showCutoffWarning", false);
    component.set("v.timeSlotList", []);

    component.set("v.SelectedTime", null);  
    component.set("v.ActualDateTime", null);
    component.set("v.BufferedDateTime", null);
    component.set("v.PickupDate", null);
    

    if(!addressId){
        return;
    }

    var action = component.get("c.getPickupSlotInfo");
    action.setParams({
        addressId : addressId
    });

    action.setCallback(this, function(response){

        if(response.getState() === "SUCCESS"){

            var data = response.getReturnValue();

            if(data){

                component.set("v.pickupStartTime", data.startTime);
                component.set("v.pickupEndTime", data.endTime);
                component.set("v.creationLeadTime", data.leadTime);
                component.set("v.pincodeName", data.pincode);
                component.set("v.cityName", data.city);
                component.set("v.zoneName", data.zone);
                component.set("v.allowedTillTime", data.allowedTill);

                component.set("v.showCutoffWarning", data.isCutoffCrossed === 'true');
                component.set("v.showSlotInfo", true);
            }
        }
    });

    $A.enqueueAction(action);
},    
    generateTimeSlots1 : function(component, event, helper) {

    var startStr = component.get("v.pickupStartTime"); // 05:00 PM
    var endStr   = component.get("v.pickupEndTime");   // 07:00 PM

    if(!startStr || !endStr){
        return;
    }

    function parseTime(str){
        var parts = str.match(/(\d+):(\d+)\s(AM|PM)/);
        var hour = parseInt(parts[1]);
        var min  = parseInt(parts[2]);
        var ampm = parts[3];

        if(ampm === "PM" && hour < 12) hour += 12;
        if(ampm === "AM" && hour === 12) hour = 0;

        return hour * 60 + min;
    }

    var startMin = parseTime(startStr);
    var endMin   = parseTime(endStr);

    // Subtract 30 minutes buffer from end
    endMin = endMin - 30;

    var slots = [];

    for(var t = startMin; t <= endMin; t += 15){

        var hour = Math.floor(t/60);
        var min  = t % 60;

        var ampm = hour >= 12 ? "PM" : "AM";
        var displayHour = hour % 12;
        if(displayHour === 0) displayHour = 12;

        var label = displayHour + ":" + (min < 10 ? "0"+min : min) + " " + ampm;

        slots.push({
            label: label,
            value: t
        });
    }

    component.set("v.timeSlotList", slots);
},
    
    generateTimeSlots : function(component, event, helper) {

    component.set("v.SelectedTime", null); // ⭐ reset previous selection

    var startStr = component.get("v.pickupStartTime");
    var endStr   = component.get("v.pickupEndTime");

    if(!startStr || !endStr){
        return;
    }

    function parseTime(str){
        var parts = str.match(/(\d+):(\d+)\s(AM|PM)/);
        var hour = parseInt(parts[1]);
        var min  = parseInt(parts[2]);
        var ampm = parts[3];

        if(ampm === "PM" && hour < 12) hour += 12;
        if(ampm === "AM" && hour === 12) hour = 0;

        return hour * 60 + min;
    }

    var startMin = parseTime(startStr);
    var endMin   = parseTime(endStr);

    endMin = endMin - 30;

    var slots = [];

    for(var t = startMin; t <= endMin; t += 15){

        var hour = Math.floor(t/60);
        var min  = t % 60;

        var ampm = hour >= 12 ? "PM" : "AM";
        var displayHour = hour % 12;
        if(displayHour === 0) displayHour = 12;

        var label = displayHour + ":" + (min < 10 ? "0"+min : min) + " " + ampm;

        slots.push({
            label: label,
            value: t
        });
    }

    component.set("v.timeSlotList", slots);
},
    
    
     handleTimeSelect : function(component, event, helper){

        var date = component.get("v.PickupDate");
        var selectedMinutes = component.get("v.SelectedTime");

        if(!date || !selectedMinutes){
            return;
        }

        selectedMinutes = parseInt(selectedMinutes);

        var actual = new Date(date);
        actual.setHours(Math.floor(selectedMinutes/60));
        actual.setMinutes(selectedMinutes % 60);

        component.set("v.ActualDateTime", actual);

        // Add 30 min buffer
        var buffered = new Date(actual.getTime() + 30 * 60000);

        component.set("v.BufferedDateTime", buffered);
    },

    
    
    
    onCheck: function(cmp, evt) {         
        var checkCmp = cmp.find("checkbox");
        console.log('VVGG :'+checkCmp.get("v.value"));
        var test = checkCmp.get("v.value");
        if(test==true)
        {
            console.log('11 true');
            cmp.set("v.stag",true);
        }
        else
        {
            console.log('11 false');
            cmp.set("v.stag",false);  
        }
        
    },
    handleSave : function(component, event, helper){
        console.log('Customer Id :'+component.get("v.CAccount.val"));
        console.log('Shipping Account Id :'+component.get("v.SelHub.val"));
        console.log('Shipping Address Id :'+component.get("v.SelHub1.val"));
        console.log('Remarks :'+component.get("v.Remarks"));
        console.log('Pickup date and Time :'+component.get("v.P_Date"));
        var CustomerAcId = component.get("v.CAccount.val");
        var ShipAcId = component.get("v.SelHub.val");
        var ShipAddressId = component.get("v.SelHub1.val");
        var remarks = component.get("v.Remarks");
        
        var showWarning = component.get("v.showCutoffWarning");

// If cutoff warning is shown, remarks must be filled
if(showWarning && (!remarks || remarks.trim() === "")){
    
    var toastEvent = $A.get("e.force:showToast");
    toastEvent.setParams({
        title : 'Remarks Required',
        message : 'Please enter Remarks because pickup cutoff warning is active.',
        type : 'error'
    });
    toastEvent.fire();

    return; 
}
        
        
        
      //  var pdate = component.get("v.P_Date");
        var pdate = component.get("v.BufferedDateTime"); // buffered
        var scheduled = component.get("v.ActualDateTime"); // actual
      
        var stg = component.get("v.stag");
        var people = component.get("v.peopl.val");
        
        var no_of_Childs = component.get("v.CAccount.childAc");
        var bill_Ac = component.get("v.BilAccount.val");
        var bill_Add = component.get("v.BilAdd.val");
        console.log('35.no_of_Childs :'+no_of_Childs);
        console.log('35.bill_Ac :'+bill_Ac);
        console.log('35.bill_Add :'+bill_Add);
        if(CustomerAcId == null){component.set("v.cac",false);}else{component.set("v.cac",true);}
        if(ShipAcId == null){component.set("v.sac",false);}else{component.set("v.sac",true);}
        if(ShipAddressId == null){component.set("v.sad",false);}else{component.set("v.sad",true);}
       // if(people == null){component.set("v.ssc",false);}else{component.set("v.ssc",true);}
        
        if(no_of_Childs !=0 && (bill_Ac==null || bill_Add==null))
        {component.set("v.man1",true);}else{component.set("v.man1",false);}
        
        if(CustomerAcId!=null && ShipAcId!=null && ShipAddressId!=null && 
          (no_of_Childs==0 || (bill_Ac!=null && bill_Add!=null)))
        {
            
            console.log('Satisfies');
            component.set("v.refresh",true);                        
            var action1 = component.get('c.SavePickup');
            action1.setParams({
                bill_Ac :bill_Ac,
                bill_Add :bill_Add,
                CAId : CustomerAcId,
                SAId : ShipAcId,
                SAddId : ShipAddressId,
                Remarks : remarks,
                 P_date : pdate, // buffered time
            ScheduledDate : scheduled, // actual time
              //  P_date : pdate,
                stg : stg,
                Receiver : people
            });
            console.log('22.CID :'+ShipAcId);
            action1.setCallback(this,function(a){
                var FVal;
                var PVal;
                var pkName;
                if (action1.getState() === 'SUCCESS') {
                    //var retObj = JSON.parse(res.getReturnValue());
                    console.log('=============success===================');
                    console.log('RES :'+a.getReturnValue());
                    var myList = a.getReturnValue();
                    for(const ele of myList){
                        console.log('Elememt : '+ele);
                        if(ele=='FAIL')
                        {
                            FVal=ele;
                            PVal='';
                        }
                        if(ele=='SUCCESS')
                        {
                            PVal=ele;
                            FVal='';
                        }                        
                        pkName=ele;
                    }
					console.log('FVal :'+FVal+' PVal'+PVal+' Name :'+pkName);
                   // if(a.getReturnValue()!='SUCCESS')
                    if(FVal=='FAIL')
                    {
                        component.set("v.dup",true);
                        component.set("v.refresh",false);  
                        component.set("v.PKName",a.getReturnValue());
                        var toastEvent = $A.get("e.force:showToast");
                        toastEvent.setParams({
                            title : 'Duplcate Pickup Error',
                            message:'Pickup Already Exists : '+a.getReturnValue(),
                            duration:' 5000',
                            key: 'info_alt',
                            type: 'error',
                            mode: 'pester'
                        });
                        toastEvent.fire();
                    }
                    else
                    {
                        
                        var toastEvent = $A.get("e.force:showToast");
                        toastEvent.setParams({
                            title: "Success!",
                            message: "The Pickup "+pkName+" has been Created successfully.",
                            type: 'success'
                            
                        });
                        toastEvent.fire();  
                        
                        component.set("v.refresh",false);          
                        var urlEvent = $A.get("e.force:navigateToURL");
                        urlEvent.setParams({
                            "url": "/a2n/o"
                        });
                        urlEvent.fire();
                        
                    }
                    
                }else if (action1.getState() === 'ERROR'){
                    var errors = action1.getError();
                    if (errors) {
                        if (errors[0] && errors[0].message) {
                            alert(errors[0].message);
                        }
                    } 
                    
                }
            });
            $A.enqueueAction(action1); 
            
            /*   
        var urlEvent = $A.get("e.force:navigateToURL");
        urlEvent.setParams({
          "url": "/a2n/o"
        });
        urlEvent.fire();
          */  
        }        
        else
        {
            console.log('Fill Account and Address Details');
            
        }
    },
    
})