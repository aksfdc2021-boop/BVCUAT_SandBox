public with sharing class TrunkController {

    @AuraEnabled(cacheable=true)
    public static List<Secure_Packaging__c> searchTrunks(String searchKey) {
        String key = '%' + (searchKey == null ? '' : searchKey.trim()) + '%';

        return [
            SELECT Id, Name, Trunk_Tear_Weight__c, File_Uploaded__c
            FROM Secure_Packaging__c
            WHERE RecordType.DeveloperName = 'Trunk'
            AND Name LIKE :key
            AND File_Uploaded__c = false
            ORDER BY LastModifiedDate DESC
            LIMIT 20
        ];
    }

    @AuraEnabled
    public static void updateTrunk(Id trunkId, Decimal weight) {

        Secure_Packaging__c trunk = [
            SELECT Id, File_Uploaded__c
            FROM Secure_Packaging__c
            WHERE Id = :trunkId
            LIMIT 1
        ];

      
        if (trunk.File_Uploaded__c) {
            throw new AuraHandledException('This trunk is already locked and cannot be updated.');
        }

       
        trunk.Trunk_Tear_Weight__c = weight;
        trunk.File_Uploaded__c = true;

        update trunk;
    }
}