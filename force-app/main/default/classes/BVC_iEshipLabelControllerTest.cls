@isTest
public class BVC_iEshipLabelControllerTest {

      private static Id setupTestData() {
          shipment__c s = new shipment__c();  
          s.RecordTypeId = Schema.SObjectType.shipment__c.getRecordTypeInfosByName().get('IEShip').getRecordTypeId();
          s.MAWB_No__c = '456 852 686';
          
          insert s;
          
        MAWB_Issue__c m = new MAWB_Issue__c();
          m.Name = '456 852 686';
          
          insert m;
          
          return s.id;
          
         
      }
    
   @isTest
    static void testIeshipLableController(){
        Id shipId = setupTestData();
        Shipment__c ship = [SELECT Id FROM Shipment__c WHERE Id = :shipId];
       
        Test.startTest();
        
        PageReference pageRef = Page.BVC_IeshipLabel;
        pageRef.getParameters().put('id', shipId);
        Test.setCurrentPage(pageRef);
        
        ApexPages.currentPage().getParameters().put('id', ship.Id);
        ApexPages.StandardController stdController = new ApexPages.StandardController(ship);
        BVC_iEshipLabelController controller = new BVC_iEshipLabelController(stdController);
        
        Test.stopTest();   
    }
}