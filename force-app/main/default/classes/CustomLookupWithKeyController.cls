/**
* @File Name : CustomLookupWithKeyController.cls
* @Description :
* @Author : Imran
* @Last Modified By :
* @Last Modified On : April 10, 2026
* @Modification Log :
*==============================================================================
* Ver | Date | Author | Modification
*==============================================================================
* 1.0 | April 10, 2026 |   | Initial Version
**/

public class CustomLookupWithKeyController {

    @AuraEnabled
    public static String getCustomLookup(String ObjName,String FilterField,String searchText)
    {
        List<sObject> sobjList;
        String res;
        System.debug('ObjName :'+ObjName);
        System.debug('FilterField :'+FilterField);
        System.debug('searchText :'+searchText);

        if(ObjName!=null)
        {
            String queryString = 'select Id,Name from '+ObjName;
            if(searchText!=null)
            {
                if(searchText.length()>=2)
                {
                    searchText='\'%'+searchText+'%\'';
                    queryString = queryString+' where '+FilterField+' like '+searchText;
                }                
            }


            queryString = queryString+' limit 1000';
			System.debug('queryString :'+queryString);
            try{
            sobjList = Database.query(queryString);
            }
            catch(exception e){
                throw new AuraHandledException('Error: '+e.getMessage());
            }
			System.debug('sobjList :'+sobjList);
            ResultWrapper testt = new ResultWrapper();
        List<ResultWrapper> lstRet = new List<ResultWrapper>();
        for(SObject s : sobjList){
            System.debug('S :'+s);
            ResultWrapper obj = new ResultWrapper();
            
            obj.objName = ObjName;
            obj.text = String.valueOf(s.get('Id')); 
            obj.val = String.valueOf(s.get('Name')); 
            lstRet.add(obj);        
        } 
        system.debug('lnokkupresp@@ '+JSON.serialize(lstRet));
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