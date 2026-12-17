@isTest
public class TrunkControllerTest {

    @testSetup
    static void setupData() {
        // Get Trunk Record Type
        RecordType rt = [
            SELECT Id 
            FROM RecordType 
            WHERE SObjectType = 'Secure_Packaging__c' 
            AND DeveloperName = 'Trunk'
            LIMIT 1
        ];

        // Create test trunks
        List<Secure_Packaging__c> trunks = new List<Secure_Packaging__c>();

        for (Integer i = 0; i < 5; i++) {
            trunks.add(new Secure_Packaging__c(
                Name = 'Test Trunk ' + i,
                RecordTypeId = rt.Id,
                Trunk_Tear_Weight__c = 10 + i
            ));
        }

        insert trunks;
    }

    @isTest
    static void testSearchTrunks() {
        Test.startTest();

        List<Secure_Packaging__c> result = TrunkController.searchTrunks('Test');

        Test.stopTest();

        System.assertNotEquals(null, result, 'Result should not be null');
        System.assert(result.size() > 0, 'Should return matching trunks');
        
        for (Secure_Packaging__c trunk : result) {
            System.assert(trunk.Name.contains('Test'), 'Name should contain search key');
        }
    }

    @isTest
    static void testSearchTrunksWithNull() {
        Test.startTest();

        List<Secure_Packaging__c> result = TrunkController.searchTrunks(null);

        Test.stopTest();

        System.assertNotEquals(null, result, 'Result should not be null');
        System.assert(result.size() > 0, 'Should return records even if search key is null');
    }

    @isTest
    static void testUpdateTrunk() {
        // Get a trunk record
        Secure_Packaging__c trunk = [
            SELECT Id, Trunk_Tear_Weight__c
            FROM Secure_Packaging__c
            LIMIT 1
        ];

        Decimal newWeight = 99.5;

        Test.startTest();

        TrunkController.updateTrunk(trunk.Id, newWeight);

        Test.stopTest();

        // Verify update
        Secure_Packaging__c updated = [
            SELECT Trunk_Tear_Weight__c
            FROM Secure_Packaging__c
            WHERE Id = :trunk.Id
        ];

        System.assertEquals(newWeight, updated.Trunk_Tear_Weight__c, 'Weight should be updated');
    }
}