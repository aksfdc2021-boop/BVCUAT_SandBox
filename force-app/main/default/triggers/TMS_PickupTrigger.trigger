trigger TMS_PickupTrigger on Pickup__c (after Insert, after update,before insert,before update) {

    //pickup sharing code...
    if(trigger.isAfter){ 

        List<Pickup__c> PickToShare = new List<Pickup__c>();
        List<String> SharingToDelete = new List<String>();

        if(trigger.isInsert){

            Set<Id> ids=new Set<Id>(); 

            for(Pickup__c  pick: trigger.new){
                if(pick.Shipper_Address__c!=null){
                    system.debug('Shipper_Address__c found');
                    ids.add(pick.id) ;
                }
            }

            if(ids !=null && ids.size()>0){
                TMS_PickupHandler.updatePickUp(ids);  
            }

            // ***** Added for Pickup Approval Queue submission *****
            Set<Id> pickupIdsForApproval = new Set<Id>();

            for(Pickup__c p : Trigger.new){
                if(String.isNotBlank(p.Remarks__c)){
                    pickupIdsForApproval.add(p.Id);
                }
            }

            if(!pickupIdsForApproval.isEmpty()){
                System.enqueueJob(new PickupApprovalSubmitQueue(pickupIdsForApproval));
            }
          
            // ***** End Added Logic *****
        }

        for(Pickup__c  pick: trigger.new){
            if(pick.BVC_Origin_Hub__c != null){
                if(trigger.isInsert)
                    PickToShare.add(pick);
                else if(pick.BVC_Origin_Hub__c != trigger.oldMap.get(pick.id).BVC_Origin_Hub__c){
                    SharingToDelete.add(pick.id);
                    PickToShare.add(pick);
                }
            }
        }

        if(SharingToDelete !=null && SharingToDelete.size()>0)
            TMS_PickupSharingHandler.DeleteShareRecords(SharingToDelete);

        if(PickToShare !=null && PickToShare.size()>0)
            TMS_PickupSharingHandler.SharePickupRecords(PickToShare);


        //share pickup to escorter assigned for pickup---starts---
        if(trigger.isUpdate){

            Set<Id> ids=new Set<Id>(); 
            Map<id,id> pickup_AssignedTo_Map = new Map<id,id>();
            Map<id,id> pickup_PreAssignedTo_Map = new Map<id,id>();
            List<String> pickupIdList = new List<String>();

            System.debug('40 PickupTriggerHelper1 Started');
            PickupTriggerHelper1.handlePickupCompleted(Trigger.new,Trigger.oldMap);
            System.debug('40 PickupTriggerHelper1 Ended');

            Set<Id> pickupIds = new Set<Id>();            

            for (Pickup__c pick : Trigger.new) {

                Pickup__c oldPickup = Trigger.oldMap.get(pick.Id);

                if(oldPickup.Physical_Pickup_Completed_Time__c!=pick.Physical_Pickup_Completed_Time__c){
                    pickupIdList.add(pick.Id);
                }

                pickupIds.add(pick.Id);
            }

            if(pickupIdList.size()>0){
                //SLACalculatorHandlerBatchHandler.callbatchHelper(pickupIdList);
            }

            Map<Id, Pickup__c> pickupWithLockMap = new Map<Id, Pickup__c>( 
                [SELECT Id, Lock_ID__c, Lock_ID__r.Name 
                 FROM Pickup__c 
                 WHERE Id IN :pickupIds]
            );

            for(Pickup__c  pick: trigger.new){

                Pickup__c oldmap = trigger.oldMap.get(pick.id);
                Pickup__c pickWithLock = pickupWithLockMap.get(pick.Id);

                if(oldmap.Lock_ID__c == null && pick.Lock_ID__c  != null){

                    if(pick.Customer_Product_Category__c == 'Hyper local'){
                        //System.enqueueJob(new BVC_IqlooLockAPIQueueable(pickWithLock.Lock_ID__r.Name,pick.Id));
                    }
                }

                if(pick.Shipper_Address__c!=null && pick.Shipper_Address__c!=trigger.oldMap.get(pick.id).Shipper_Address__c){
                    system.debug('Shipper_Address__c found');
                    ids.add(pick.id) ;
                }

                if(pick.Pickup_Assigned_To__c != trigger.oldMap.get(pick.id).Pickup_Assigned_To__c && pick.Pickup_Assigned_To__c !=null){
                    system.debug('assigned');
                    pickup_AssignedTo_Map.put(pick.id,pick.Pickup_Assigned_To__c);
                }

                if(trigger.oldMap.get(pick.id).Pickup_Assigned_To__c != null && 
                   pick.Pickup_Assigned_To__c != trigger.oldMap.get(pick.id).Pickup_Assigned_To__c){
                    pickup_PreAssignedTo_Map.put(pick.id, trigger.oldMap.get(pick.id).Pickup_Assigned_To__c);
                }
            }

            if(pickup_PreAssignedTo_Map !=null && pickup_PreAssignedTo_Map.size()>0){
                TMS_PickupSharingHandler.deleteSharingForEscorters(pickup_PreAssignedTo_Map);
            }

            if(pickup_AssignedTo_Map !=null && pickup_AssignedTo_Map.size()>0){
                TMS_PickupSharingHandler.SharingForEscorters(pickup_AssignedTo_Map);
            }

            if(ids !=null && ids.size()>0){
                TMS_PickupHandler.updatePickUp(ids);  
            }
        }

        //share pickup to escorter assigned for pickup---ends---
    }


    //Used for Pickupfield update
    if(Trigger.isBefore && Trigger.isInsert){

       // PickupCutoffValidator.validatePickupTime(Trigger.new);
        TMS_PickupHandler.updatepickupFields(Trigger.new);

        updateBillingAccountPickup billingAccountUpdater = new updateBillingAccountPickup();
        billingAccountUpdater.updateBillingAccounts(Trigger.new, new Map<Id, Pickup__c>());
    }


    //Code added by Rafi Khan for OTP generation
    if(Trigger.isBefore){

        if (Trigger.isInsert || Trigger.isUpdate) {

            for(Pickup__c  pick: trigger.new){  

                if(Trigger.isUpdate){
                    Pickup__c oldPickup = trigger.OldMap.get(pick.Id);

                    if(pick.Pickup_Status__c=='Completed' && 
                       oldPickup.Pickup_Status__c!=pick.Pickup_Status__c){

                        pick.Physical_Pickup_Completed_Time__c = System.now();
                    }
                }
            }

            for (Pickup__c pick : trigger.new) {

                if (pick.Pickup_Assigned_To__c != null && 
                   pick.OTP__c == null && 
                   (trigger.isInsert || (trigger.isUpdate && trigger.oldMap.get(pick.Id).OTP__c == null))) {

                    Integer otpLength = 4;
                    String allowedChars = '0123456789';
                    String otp = '';

                    while (otp.length() < otpLength) {

                        Integer randomIndex = Math.mod(
                            Math.abs(Crypto.getRandomInteger()), 
                            allowedChars.length()
                        );

                        otp += allowedChars.charAt(randomIndex);
                    }

                    pick.OTP__c = otp;
                }  
            }
        }
    }


    //Added By Sanket
    if (Trigger.isBefore && Trigger.isUpdate) {
        PickupStatusValidator.validatePickupStatus(Trigger.new, Trigger.oldMap);
    }

}