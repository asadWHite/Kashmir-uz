import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:kashmir_decor/app/providers.dart';
import 'package:kashmir_decor/app/app.dart';
import 'package:kashmir_decor/catalog/domain.dart' as d;
import 'package:kashmir_decor/localization/generated/app_localizations.dart';

class MemoryCatalog implements d.Catalog {
  final sent=<String>[];
  @override Future<d.Feed> read(String section,String locale) async {
    if(section.startsWith('curtains')){
      return d.Feed([d.Record({'id':3,'kind':'curtain','slug':'sample','title':'Sample $locale','description':'Description','category':'Fabric'})]);
    }
    return const d.Feed([]);
  }
  @override Future<void> inquire(String name,String phone,String message) async {sent.add(message);}
}
void main(){
  test('all generated locales switch without cross-language reuse',()async{
    for(final entry in {'uz':'Pardalar','ru':'Шторы','en':'Curtains'}.entries){
      expect((await AppLocalizations.delegate.load(Locale(entry.key))).curtains,entry.value);
    }
  });
  testWidgets('catalog opens the intended record, saves its stable ID and confirms contact', (tester)async{
    SharedPreferences.setMockInitialValues({'locale':'en'});
    final prefs=await SharedPreferences.getInstance(), api=MemoryCatalog();
    final container=ProviderContainer(overrides:[preferences.overrideWithValue(prefs),catalog.overrideWithValue(api)]);
    addTearDown(container.dispose);
    await tester.pumpWidget(UncontrolledProviderScope(container:container,child:const KashmirApp()));
    await tester.pumpAndSettle();
    final router=container.read(routing);
    router.push('/collections');
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Sample en').last);
    await tester.tap(find.text('Sample en').last);
    await tester.pumpAndSettle();
    expect(router.routeInformationProvider.value.uri.path,'/curtains/sample');
    await tester.ensureVisible(find.text('Save'));
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(prefs.getStringList('saved'),['3']);
    await tester.ensureVisible(find.text('Consultation').last);
    await tester.tap(find.text('Consultation').last);
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).first,'Tester');
    await tester.enterText(find.byType(TextField).last,'A local inquiry');
    await tester.ensureVisible(find.text('Send inquiry'));
    await tester.tap(find.text('Send inquiry'));
    await tester.pumpAndSettle();
    expect(api.sent,['A local inquiry']);expect(find.text('Inquiry received'),findsOneWidget);
  });
}