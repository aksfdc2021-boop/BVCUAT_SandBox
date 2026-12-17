/**
 * Author Name :Ashok
 * Date : 17-17-2026
 */
public with sharing class AcController {
        /**  
         * This Method is sample Method
        */
    public static void Displydata(String name)
    {
        String localName = name + 'new Name';
        System.debug('Line no 7 Name :'+localName);
    }
}