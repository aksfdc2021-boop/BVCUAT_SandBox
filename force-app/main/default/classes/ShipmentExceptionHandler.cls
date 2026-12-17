public class ShipmentExceptionHandler {

    public static void handleAfter(List<Shipment_Exception__c> newList, Map<Id, Shipment_Exception__c> oldMap){

        Set<Id> shipmentIdsToSetTrue = new Set<Id>();
        Set<Id> shipmentIdsToCheckForClose = new Set<Id>();

        for(Shipment_Exception__c rec : newList){

            if(oldMap == null){
                if(rec.Shipment__c != null){
                    shipmentIdsToSetTrue.add(rec.Shipment__c);
                }
            }

            if(oldMap != null){
                Shipment_Exception__c oldRec = oldMap.get(rec.Id);

                if(rec.Status__c == 'Closed' && oldRec.Status__c != 'Closed'){
                    if(rec.Shipment__c != null){
                        shipmentIdsToCheckForClose.add(rec.Shipment__c);
                    }
                }
            }
        }

        List<Shipment__c> shipmentsToUpdate = new List<Shipment__c>();

        if(!shipmentIdsToSetTrue.isEmpty()){
            for(Id shipId : shipmentIdsToSetTrue){
                Shipment__c shipObj = new Shipment__c();
                shipObj.Id = shipId;
                shipObj.Shipment_Lost__c = true;
                shipmentsToUpdate.add(shipObj);
            }
        }

        if(!shipmentIdsToCheckForClose.isEmpty()){

            Map<Id, Integer> openExceptionCount = new Map<Id, Integer>();

            for(AggregateResult ar : [SELECT Shipment__c shipId, COUNT(Id) cnt FROM Shipment_Exception__c WHERE Shipment__c IN :shipmentIdsToCheckForClose AND Status__c != 'Closed' GROUP BY Shipment__c]){
                openExceptionCount.put((Id)ar.get('shipId'), (Integer)ar.get('cnt'));
            }

            for(Id shipId : shipmentIdsToCheckForClose){
                if(!openExceptionCount.containsKey(shipId)){
                    Shipment__c tmpShip = new Shipment__c();
                    tmpShip.Id = shipId;
                    tmpShip.Shipment_Lost__c = false;
                    shipmentsToUpdate.add(tmpShip);
                }
            }
        }

        if(!shipmentsToUpdate.isEmpty()){
            update shipmentsToUpdate;
        }
    }
}