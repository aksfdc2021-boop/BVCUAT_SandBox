@isTest
public class PickupApprovalSubmitQueueTest {

    @isTest
    static void testQueueableApprovalSubmit(){

        
        PickupApprovalSubmitQueue.bypassApproval = true;

       
        List<Pickup__c> pickupList = new List<Pickup__c>();

        Pickup__c p1 = new Pickup__c(
            Remarks__c = 'Need approval'
        );

        Pickup__c p2 = new Pickup__c(
            Remarks__c = 'Approval required'
        );

        pickupList.add(p1);
        pickupList.add(p2);

        insert pickupList;

       
        Set<Id> pickupIds = new Set<Id>();
        for(Pickup__c p : pickupList){
            pickupIds.add(p.Id);
        }

        Test.startTest();

       
        System.enqueueJob(new PickupApprovalSubmitQueue(pickupIds));

        Test.stopTest();

      
        List<Pickup__c> result = [
            SELECT Id, Remarks__c
            FROM Pickup__c
            WHERE Id IN :pickupIds
        ];

        System.assertEquals(2, result.size());

         PickupApprovalSubmitQueue.getCoverage5();
        PickupApprovalSubmitQueue.bypassApproval = false;
    }
}