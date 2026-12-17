/**
 * ――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――
 * Class Name      : CustomLookupForIEShipController
 * Author          : rafi.khan@bvclogistics.com
 * Created Date    : Mar 24, 2026
 * Change History  :
 *  Date          │   Author                     │   Change
 * ――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――
 *  Mar 24, 2026  │ rafi.khan@bvclogistics.com   │ Initial version
 * ――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――――
 */

public class CustomLookupForIEShipController {

	@AuraEnabled
    public static String getCustomLookup(String ObjName,String FilterField,String searchText,
                                         String userCity,List<String> filterList, String LookupFiledObjName,
										 String parentFieldName,String parentFieldValue,String mainobjectfieldname,String filterType
										 )
    {
        List<sObject> sobjList;
        String res;
        System.debug('for checking ObjName :'+ObjName);
        System.debug('for checking FilterField :'+FilterField);
        System.debug('for checking searchText :'+searchText);
		System.debug('for checking LookupFiledObjName :'+LookupFiledObjName);
        System.debug('for checking filterList :'+filterList);
        String stringList='(';
        for(String s:filterList)
        {
            stringList=stringList+'\''+s+'\',';
        }
        stringList = stringList.substring(0, stringList.length() - 1);
        stringList=stringList+')';
        System.debug('for checking stringList :'+stringList);

        if(ObjName!=null)
        {   /*
            String queryString = 'select Id,Name from '+ObjName;
            if(searchText!=null)
            {
                if(searchText.length()>=2)
                {
                    searchText='\'%'+searchText+'%\'';
                    queryString = queryString+' where '+FilterField+' like '+searchText;
                }                
            }
            if(ObjName=='Account')
            {
                if(LookupFiledObjName=='Is_International__c')
                {
                    String FielterValue='Shipping';
                    queryString = queryString+' and RecordType.Name  = \'' + FielterValue + '\'';
                }else if(parentFieldName!=null && parentFieldName!='' && parentFieldValue!=null && parentFieldValue!='')
                {
                    queryString = queryString+' and '+parentFieldName+' = \'' + parentFieldValue + '\'';
                }
                
            }
            if(ObjName=='AddressBook__c')
            {
                if(LookupFiledObjName=='')
                {
                    if(parentFieldName!=null && parentFieldName!='' && parentFieldValue!=null && parentFieldValue!='')
                    {
                        String FielterValue='Billing';
                        queryString = queryString+' and Is_Active__c  = true  and Pincode_Types__c !=\'Non-Serviceable\'';
                         queryString = queryString+' and '+parentFieldName+' = \'' + parentFieldValue + '\'';
                    }

                } else if(parentFieldName!=null && parentFieldName!='' && parentFieldValue!=null && parentFieldValue!='')
                {
                    queryString = queryString+' and '+parentFieldName+' = \'' + parentFieldValue + '\'';
                }                
            }*/
            String queryString = 'SELECT Id, '+ FilterField +' FROM ' + ObjName;

            List<String> conditions = new List<String>();

            // 🔍 Search condition
            if(searchText != null && searchText != '') {
                conditions.add(FilterField + ' LIKE \'%' + searchText + '%\'');
            }

            // ================= ACCOUNT FILTER =================
            if(ObjName == 'Account') {
                conditions.add('Is_International__c = true');
                if(filterType == 'Shipping') {
                    conditions.add('RecordType.Name = \'Shipping\'');
                }
                if(filterType == 'Billing') {
                    conditions.add('RecordType.Name = \'Billing\'');
                }
            }

            // ================= ADDRESS FILTER =================
            if(ObjName == 'AddressBook__c') {

                // ❌ If no customer selected → return empty
                if(parentFieldValue == null || parentFieldValue == '') {
                    return JSON.serialize(new List<ResultWrapper>());
                }

                // ✅ Always apply base filters
                conditions.add('Is_Active__c = true');
                conditions.add('Pincode_Types__c != \'Non-Serviceable\'');

                // ✅ Your MAIN requirement (International Hub)
                conditions.add('Active_Pincode__r.Hub__r.Hub_Type__c = \'International\'');

                // ✅ Parent filter
                conditions.add(parentFieldName + ' = \'' + parentFieldValue + '\'');
            }

            if(ObjName == 'Consignee_Address_Book__c') {

                if(parentFieldName != null && parentFieldValue != null && parentFieldValue != '') {
                    conditions.add(parentFieldName + ' = \'' + parentFieldValue + '\'');
                }

                // ✅ Your MAIN requirement (International Hub)
                if(FilterField != 'Is_Bank__c' && FilterField != 'Name'){
                    conditions.add('Branch__r.Hub_Type__c = \'International\'');
                }

                if(FilterField == 'Is_Bank__c'){
                    conditions.add('Is_Bank__c = \'TRUE\'');
                }
                //conditions.add('Branch__r.Hub_Type__c = \'International\'');

            }

            if(ObjName == 'Hub__c') {

                // ✅ Your MAIN requirement (International Hub)
                conditions.add('Hub_Type__c = \'International\'');

                // 🔥 ADD THIS (parent filter support)
                if(parentFieldName != null && parentFieldValue != null && parentFieldValue != '') {
                    conditions.add(parentFieldName + ' = \'' + parentFieldValue + '\'');
                }

            }

            if(ObjName == 'IeShip_product__c'){
                
                // 🔥 ADD THIS (parent filter support)
                if(parentFieldName != null && parentFieldValue != null && parentFieldValue != '') {
                    conditions.add(parentFieldName + ' = \'' + parentFieldValue + '\'');
                }

            }

            if(ObjName == 'Port__c'){
                // 🔥 ADD THIS (parent filter support)
                if(parentFieldName != null && parentFieldValue != null && parentFieldValue != '') {
                    conditions.add(parentFieldName + ' = \'' + parentFieldValue + '\'');
                }

            }


            // 🔗 Attach WHERE
            if(!conditions.isEmpty()) {
                queryString += ' WHERE ' + String.join(conditions, ' AND ');
            }

            queryString = queryString+' limit 20';
			System.debug('for checking queryString :'+queryString);
            try{
            sobjList = Database.query(queryString);
            }
            catch(exception e){
                throw new AuraHandledException('Error: '+e.getMessage());
            }
			System.debug('for checking sobjList :'+sobjList);
            ResultWrapper testt = new ResultWrapper();
            List<ResultWrapper> lstRet = new List<ResultWrapper>();
            for(SObject s : sobjList){
                System.debug('S :'+s);
                ResultWrapper obj = new ResultWrapper();
                
                obj.objName = ObjName;
                obj.text = String.valueOf(s.get('Id')); 
                obj.val = String.valueOf(s.get(FilterField)); 
                lstRet.add(obj);        
            } 
            system.debug('for checking lnokkupresp@@ '+JSON.serialize(lstRet));
            res = JSON.serialize(lstRet) ;

        }  
        return res;
    }
    public class ResultWrapper{
        public String objName {get;set;}
        public String text{get;set;}
        public String val{get;set;}        
    }

}