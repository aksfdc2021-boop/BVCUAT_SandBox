trigger ShipmentExceptionTrigger on Shipment_Exception__c (after insert, after update) {
    
    if(Trigger.isAfter){
        ShipmentExceptionHandler.handleAfter(Trigger.new, Trigger.oldMap);
    }
}