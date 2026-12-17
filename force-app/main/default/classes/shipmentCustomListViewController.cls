public class shipmentCustomListViewController 
{
    @AuraEnabled
    public static List<Shipment__c> getShipmentRecords() {
        return [ SELECT Id, Name, BVC_Ship_Type__c,Customer__c,Customer__r.Name,Shipping_Note_Number__c,CreatedDate,
                Destination_Hub__c,Destination_Hub__r.Name,Origin_Hub__c,Origin_Hub__r.Name,Tracking_Status__c 
                FROM Shipment__c ORDER BY CreatedDate DESC LIMIT 2000 ];
    }
}