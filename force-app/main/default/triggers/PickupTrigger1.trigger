trigger PickupTrigger1 on Pickup__c (after insert) {

    Set<Id> pickupIds = new Set<Id>();

    for(Pickup__c p : Trigger.new){
        if(String.isNotBlank(p.Remarks__c)){
            pickupIds.add(p.Id);
        }
    }

    if(!pickupIds.isEmpty()){
        System.enqueueJob(new PickupApprovalSubmitQueue(pickupIds));
    }
}