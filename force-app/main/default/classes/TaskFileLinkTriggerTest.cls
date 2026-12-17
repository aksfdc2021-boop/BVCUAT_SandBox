@isTest
public class TaskFileLinkTriggerTest {

    @isTest
    static void testFileLinkToTask() {

        // Step 1: Create Task
        Task t = new Task(
            Subject = 'Test Task',
            Status = 'Not Started',
            Priority = 'Normal'
        );
        insert t;

        // Step 2: Create File (ContentVersion)
        ContentVersion cv = new ContentVersion(
            Title = 'Test File',
            PathOnClient = 'TestFile.txt',
            VersionData = Blob.valueOf('Sample File Content')
        );
        insert cv;

        // Step 3: Get ContentDocumentId
        ContentVersion insertedCV = [
            SELECT Id, ContentDocumentId
            FROM ContentVersion
            WHERE Id = :cv.Id
            LIMIT 1
        ];

        // Step 4: Link File to Task (this fires trigger)
        ContentDocumentLink cdl = new ContentDocumentLink(
            ContentDocumentId = insertedCV.ContentDocumentId,
            LinkedEntityId = t.Id,
            ShareType = 'V'
        );

        Test.startTest();
        insert cdl;
        Test.stopTest();

        // Step 5: Verify Task updated
        Task updatedTask = [
            SELECT Id, Has_Attachment__c
            FROM Task
            WHERE Id = :t.Id
        ];

        System.assertEquals(true, updatedTask.Has_Attachment__c,
            'Task should be marked as having attachment');
    }
}