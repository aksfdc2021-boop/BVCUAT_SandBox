public with sharing class CancelDeliveryController {

    @AuraEnabled(cacheable=true)
    public static User getUserInfo() {
        return [SELECT Id, Name FROM User WHERE Id = :UserInfo.getUserId()];
    }

    @AuraEnabled
    public static void cancelDelivery(Id recordId,String reason,String base64Data){

        try{

            Decimal delAttempts;
            String shipId;

            Delivery__c delivery = [SELECT Id, Shipment__c, Delivery_Attempts__c FROM Delivery__c WHERE Id = :recordId LIMIT 1];
            if(delivery.Delivery_Attempts__c == null){
                delAttempts = 0;
            } else {
                delAttempts = delivery.Delivery_Attempts__c;
            }
            delivery.Status__c = 'Cancelled';
            delivery.Delivery_Cancellation_Reason__c = reason;
            delivery.Delivery_Attempts__c = delAttempts + 1;
            if(delivery.Shipment__c != null){
                shipId = delivery.Shipment__c;
            }
            update delivery;



            if(String.isNotBlank(base64Data)){

                String fileName = 'CancelDelivery_' + Datetime.now().getTime() + '.jpg';

                Blob body = EncodingUtil.base64Decode(base64Data);

                ContentVersion cv = new ContentVersion();
                cv.Title = fileName;
                cv.PathOnClient = fileName;
                cv.VersionData = body;
                cv.FirstPublishLocationId = shipId;
                
                insert cv;
            }

        }
        catch(Exception e){

            throw new AuraHandledException(e.getMessage());

        }

    }

}