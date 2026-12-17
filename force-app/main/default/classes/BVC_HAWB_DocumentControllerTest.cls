@isTest
public class BVC_HAWB_DocumentControllerTest {

    @testSetup
    private static void setupData() {
        
           Linehaul__c l = new Linehaul__c();
           l.MAWB_Number__c = '456 852 686';
            
           insert l;
            
            
          shipment__c s = new shipment__c();  
          s.RecordTypeId = Schema.SObjectType.shipment__c.getRecordTypeInfosByName().get('IEShip').getRecordTypeId();
          s.MAWB_No__c = '456 852 686';
          s.Through__c = 'UPS';
          s.MAWB__c = l.id;
          s.Bill_Number__c = 545644;
          s.HAWB_No__c = 'IPKS56445';  
          s.Tracking_No__c = 'TRK5454';
          s.Gr_Wt_and_UOM_By_default_its_KGS__c = 54.2;
          s.Fright_Type__c = 'Prepaid';
          insert s;
              
         MAWB_Issue__c m = new MAWB_Issue__c();
          m.Name = '456 852 686';
          m.Partner__c ='UPS';
          m.MAWB_Number__c = '456 852 686';
          insert m;
        
          hub__c hb = new hub__c();
          hb.name ='HYDERABAD';
          HB.Hub_Type__c = 'International'; 
          insert hb;
        
     
       
      }
    
    @isTest
    public static void testMethod1(){
        
        Shipment__c ship = [SELECT Id,MAWB_No__c,Through__c,MAWB__c,MAWB__r.id FROM Shipment__c LIMIT 1];
        MAWB_Issue__c missue = [SELECT Id,Partner__c ,name FROM MAWB_Issue__c LIMIT 1];
        Linehaul__c l = [select id ,name,MAWB_Number__c from Linehaul__c LIMIT 1]; 
        User u = [SELECT User_Hub__c FROM User WHERE Id = :UserInfo.getUserId() ];
        List<Hub__c> hubs = [SELECT Id FROM Hub__c  WHERE Name = :u.User_Hub__c AND Hub_Type__c = 'International' LIMIT 1];
        
        List<id>shipmentIds = new list<id>();
        shipmentIds.add(l.id);
        
        Test.startTest();
            PageReference pageRef = Page.BVC_MAWB_Document_VF;
            pageRef.getParameters().put('shipmentId', ship.id);
            pageRef.getParameters().put('type', 'N');
            Test.setCurrentPage(pageRef);
            BVC_HAWB_DocumentController controller = new BVC_HAWB_DocumentController();
            controller.getIsUPS();
            controller.getIsPrepaid();
            controller.getIsFedEx();
            controller.getIsCollect();
            controller.redirectToPDF();
        
        Test.stopTest();
        
       
    }
    
}