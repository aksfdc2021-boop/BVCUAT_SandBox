public with sharing class AccountPANValidatorUAT {

    private static final String PAN_REGEX = '^[A-Z]{5}[0-9]{4}[A-Z]{1}$';

    public static void validatePAN(List<Account> accounts){

        if(accounts == null || accounts.isEmpty()){
            System.debug('No accounts received for validation');
            return;
        }

        for(Account acc : accounts){

            if(acc == null) continue;

            String originalPAN = acc.PAN_Number_of_Entity__c;

            // BLANK PAN
            if(String.isBlank(originalPAN)){
                acc.AI_Remarks__c = 'INVALID';
                acc.AI_Shortcode__c = 'BLANK-INVALID';
                continue;
            }

            String pan = originalPAN.trim();

            Boolean hadLowerCase = !pan.equals(pan.toUpperCase());

            pan = pan.toUpperCase();

            acc.PAN_Number_of_Entity__c = pan;

            // LENGTH CHECK
            if(pan.length() != 10){
                acc.AI_Remarks__c = 'INVALID';
                acc.AI_Shortcode__c = 'LENGTH-INVALID';
                continue;
            }

            // FORMAT CHECK
            if(!Pattern.matches(PAN_REGEX, pan)){
                acc.AI_Remarks__c = 'INVALID';
                acc.AI_Shortcode__c = 'FORMAT-INVALID';
                continue;
            }

            // LETTER REPETITION CHECK (>3 INVALID)
            if(hasLetterRepeatMoreThanThree(pan)){
                acc.AI_Remarks__c = 'INVALID';
                acc.AI_Shortcode__c = 'DUP-LETTER-INVALID';
                continue;
            }

            // NUMBER CONSECUTIVE CHECK (3 SAME DIGITS INVALID)
            if(hasThreeConsecutiveNumbers(pan)){
                acc.AI_Remarks__c = 'INVALID';
                acc.AI_Shortcode__c = 'DUP-NUMBER-INVALID';
                continue;
            }

            // VALID PAN
            acc.AI_Remarks__c = 'VALID';

            if(hadLowerCase){
                acc.AI_Shortcode__c = 'LOWERCASE-CORRECTED-' + pan;
            }
            else{
                acc.AI_Shortcode__c = 'VALID-' + pan;
            }
        }
    }

    public static void validateSpecificAccounts(Set<Id> accountIds){

        if(accountIds == null || accountIds.isEmpty()){
            System.debug('No Account IDs passed.');
            return;
        }

        List<Account> accList = [
            SELECT Id,
                   Name,
                   PAN_Number_of_Entity__c,
                   Customer_Status__c,
                   AI_Remarks__c,
                   AI_Shortcode__c
            FROM Account
            WHERE Id IN :accountIds
        ];

        validatePAN(accList);

        Database.update(accList,false);
    }

    // LETTER REPETITION CHECK
    private static Boolean hasLetterRepeatMoreThanThree(String value){

        Map<String,Integer> letterCount = new Map<String,Integer>();

        for(Integer i = 0; i < value.length(); i++){

            String ch = value.substring(i,i+1);

            if(ch >= 'A' && ch <= 'Z'){

                if(letterCount.containsKey(ch)){
                    letterCount.put(ch, letterCount.get(ch) + 1);
                }
                else{
                    letterCount.put(ch,1);
                }

                if(letterCount.get(ch) > 3){
                    return true;
                }
            }
        }

        return false;
    }

    // NUMBER CONSECUTIVE CHECK (3 SAME DIGITS)
    private static Boolean hasThreeConsecutiveNumbers(String value){

        Integer repeatCount = 1;

        for(Integer i = 1; i < value.length(); i++){

            String prev = value.substring(i-1,i);
            String curr = value.substring(i,i+1);

            if(prev == curr && curr >= '0' && curr <= '9'){
                repeatCount++;

                if(repeatCount >= 3){
                    return true;
                }
            }
            else{
                repeatCount = 1;
            }
        }

        return false;
    }
}