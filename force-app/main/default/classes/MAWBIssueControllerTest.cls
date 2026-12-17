@isTest
public class MAWBIssueControllerTest {

    @testSetup
    static void setupData() {

        // Create Linehaul (used in createMAWB logic)
        Linehaul__c lh = new Linehaul__c(
            MAWB_Number__c = 'MAWB123',
            Is_International__c = true,
            MAISSUEYN__c = false
        );
        insert lh;

        // Create MAWB Issue record
        MAWB_Issue__c issue = new MAWB_Issue__c(
            MAWB_Number__c = 'MAWB123',
            Partner__c = 'DHL'
        );
        insert issue;
    }

    // ---------------- GET LIST ----------------
    @isTest
    static void testGetMAWBList() {

        Test.startTest();
        List<MAWB_Issue__c> result = MAWBIssueController.getMAWBList();
        Test.stopTest();

        System.assert(result.size() > 0);
    }

    // ---------------- CREATE (WITH LINEHAUL MATCH) ----------------
    @isTest
    static void testCreateMAWB_WithLinehaul() {

        MAWB_Issue__c rec = new MAWB_Issue__c(
            MAWB_Number__c = 'MAWB123', // matches Linehaul
            Partner__c = 'DHL'
        );

        Test.startTest();
        Id recId = MAWBIssueController.createMAWB(rec);
        Test.stopTest();

        System.assertNotEquals(null, recId);

        // Verify Linehaul updated
        Linehaul__c lh = [
            SELECT MAISSUEYN__c 
            FROM Linehaul__c 
            WHERE MAWB_Number__c = 'MAWB123' 
            LIMIT 1
        ];

        System.assertEquals(true, lh.MAISSUEYN__c);
    }

    // ---------------- CREATE (NO LINEHAUL MATCH) ----------------
    @isTest
    static void testCreateMAWB_WithoutLinehaul() {

        MAWB_Issue__c rec = new MAWB_Issue__c(
            MAWB_Number__c = 'NEWMAWB999', // no matching Linehaul
            Partner__c = 'UPS'
        );

        Test.startTest();
        Id recId = MAWBIssueController.createMAWB(rec);
        Test.stopTest();

        System.assertNotEquals(null, recId);
    }

    // ---------------- UPDATE ----------------
    @isTest
    static void testUpdateMAWB() {

        MAWB_Issue__c rec = [SELECT Id, Partner__c FROM MAWB_Issue__c LIMIT 1];

        rec.Partner__c = 'UPS';

        Test.startTest();
        MAWBIssueController.updateMAWB(rec);
        Test.stopTest();

        MAWB_Issue__c updated = [SELECT Partner__c FROM MAWB_Issue__c WHERE Id = :rec.Id];

        System.assertEquals('UPS', updated.Partner__c);
    }
}