@isTest
public class hawbConfirmationControllerTest {


    @testSetup
    private static void setupData() {
          shipment__c s = new shipment__c();  
          s.RecordTypeId = Schema.SObjectType.shipment__c.getRecordTypeInfosByName().get('IEShip').getRecordTypeId();
          s.MAWB_No__c = '456 852 686';
         s.Through__c = 'UPS';
          
          insert s;
          
        MAWB_Issue__c m = new MAWB_Issue__c();
          m.Name = '456 852 686';
          m.Partner__c ='UPS';
         insert m;
        
          hub__c hb = new hub__c();
          hb.name ='HYDERABAD';
          HB.Hub_Type__c = 'International'; 
          insert hb;
       
      }
    @isTest
    public static void testMethod1(){
        
        Shipment__c ship = [SELECT Id,MAWB_No__c,Through__c FROM Shipment__c LIMIT 1];
        MAWB_Issue__c missue = [SELECT Id,Partner__c ,name FROM MAWB_Issue__c LIMIT 1];
        
        User u = [SELECT User_Hub__c FROM User WHERE Id = :UserInfo.getUserId() ];
       List<Hub__c> hubs = [SELECT Id FROM Hub__c  WHERE Name = :u.User_Hub__c AND Hub_Type__c = 'International' LIMIT 1];
        
        List<id>shipmentIds = new list<id>();
        shipmentIds.add(ship.id);
        
        Test.startTest();
        hawbConfirmationController.fetchShipmentsByMAWB(missue.name,missue.Partner__c);
        hawbConfirmationController.updateMawbStatusBulk(shipmentIds);
        hawbConfirmationController.isUserAllowed();
        Test.stopTest();
    }
}