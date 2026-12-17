public with sharing class PANValidator implements Database.Batchable<SObject>{

    private static final String PAN_REGEX = '^[A-Z]{5}[0-9]{4}[A-Z]{1}$';

    // ================= START =================
    public Database.QueryLocator start(Database.BatchableContext bc){
        return Database.getQueryLocator([
            SELECT Id,
                   PAN_Number_of_Entity__c,
                   AI_Remarks__c,
                   AI_Shortcode__c,
                   RecordTypeId,
                   Customer_Status__c
            FROM Account
            WHERE RecordType.DeveloperName = 'Shipping'
            AND Customer_Status__c = 'Active'
        ]);
    }

    // ================= EXECUTE =================
    public void execute(Database.BatchableContext bc, List<Account> scope){
        validatePAN(scope);
        Database.update(scope,false);
    }

    // ================= FINISH =================
    public void finish(Database.BatchableContext bc){
        System.debug('PAN Validation Completed Successfully');
    }

    // ================= MAIN LOGIC =================
    public static void validatePAN(List<Account> accounts){

        if(accounts == null || accounts.isEmpty()){
            return;
        }

        Id shippingRT = Schema.SObjectType.Account
            .getRecordTypeInfosByDeveloperName()
            .get('Shipping')
            .getRecordTypeId();

        for(Account acc : accounts){

            if(acc == null) continue;

            // ✅ SHIPPING + ACTIVE ONLY
            if(acc.RecordTypeId != shippingRT || acc.Customer_Status__c != 'Active'){
                continue;
            }

            String originalPAN = acc.PAN_Number_of_Entity__c;

            // BLANK
            if(String.isBlank(originalPAN)){
                acc.AI_Remarks__c = 'INVALID';
                acc.AI_Shortcode__c = 'BLANK-INVALID';
                continue;
            }

            String pan = originalPAN.trim();

            Boolean hadLowerCase = !pan.equals(pan.toUpperCase());

            pan = pan.toUpperCase();
            acc.PAN_Number_of_Entity__c = pan;

            // LENGTH
            if(pan.length() != 10){
                acc.AI_Remarks__c = 'INVALID';
                acc.AI_Shortcode__c = 'LENGTH-INVALID';
                continue;
            }

            // FORMAT
            if(!Pattern.matches(PAN_REGEX, pan)){
                acc.AI_Remarks__c = 'INVALID';
                acc.AI_Shortcode__c = 'FORMAT-INVALID';
                continue;
            }

            // CONTINUOUS REPETITION > 3
            if(hasMoreThanThreeContinuousChars(pan)){
                acc.AI_Remarks__c = 'INVALID';
                acc.AI_Shortcode__c = 'DUP-CONTINUOUS-INVALID';
                continue;
            }

            // VALID
            acc.AI_Remarks__c = 'VALID';

            if(hadLowerCase){
                acc.AI_Shortcode__c = 'LOWERCASE-CORRECTED-' + pan;
            } else {
                acc.AI_Shortcode__c = 'VALID-' + pan;
            }
        }
    }

    // ================= HELPER =================
    private static Boolean hasMoreThanThreeContinuousChars(String value){

        Integer count = 1;

        for(Integer i = 1; i < value.length(); i++){

            if(value.substring(i,i+1) == value.substring(i-1,i)){
                count++;

                if(count > 3){
                    return true;
                }
            } else {
                count = 1;
            }
        }
        return false;
    }

    // ================= RUN =================
    public static void runBatch(){
        Database.executeBatch(new PANValidator(), 200);
    }
}