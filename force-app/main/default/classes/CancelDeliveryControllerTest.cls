@isTest
public class CancelDeliveryControllerTest {

    @testSetup
    static void setupData() {
        Delivery__c delivery = new Delivery__c();
        delivery.Status__c = 'Accepted';
        delivery.Delivery_Attempts__c = null; 
        insert delivery;
    }

    @isTest
    static void testGetUserInfo() {
        Test.startTest();
        User u = CancelDeliveryController.getUserInfo();
        Test.stopTest();

    }

    @isTest
    static void testCancelDelivery_WithImage() {
        Delivery__c delivery = [SELECT Id FROM Delivery__c LIMIT 1];

        String base64Data = EncodingUtil.base64Encode(Blob.valueOf('Test Image'));

        Test.startTest();
        CancelDeliveryController.cancelDelivery(delivery.Id, 'Customer not available', base64Data);
        Test.stopTest();
    }

    @isTest
    static void testCancelDelivery_WithoutImage() {
        Delivery__c delivery = [SELECT Id, Delivery_Attempts__c FROM Delivery__c LIMIT 1];

        Test.startTest();
        CancelDeliveryController.cancelDelivery(delivery.Id, 'Wrong address', null);
        Test.stopTest();

    }

    @isTest
    static void testCancelDelivery_ExceptionScenario() {
        Test.startTest();
        try {
            CancelDeliveryController.cancelDelivery(null, 'Error Case', null);
            System.assert(false, 'Exception should have been thrown');
        } catch (AuraHandledException e) {
            System.assert(e.getMessage() != null);
        }
        Test.stopTest();
    }
}