from django.db import migrations


def seed(apps, schema_editor):
    makes = apps.get_model("djangoapp", "CarMake")
    models = apps.get_model("djangoapp", "CarModel")
    for brand, sedan, suv in [('Toyota','Camry','RAV4'), ('Honda','Accord','CR-V'),
                              ('Ford','Fusion','Escape'), ('Audi','A6','Q5'),
                              ('BMW','330i','X3')]:
        make = makes.objects.create(name=brand, description=f'{brand} passenger vehicles')
        models.objects.create(car_make=make, name=sedan, type='Sedan', year=2020)
        models.objects.create(car_make=make, name=suv, type='SUV', year=2023)


class Migration(migrations.Migration):
    dependencies = [('djangoapp', '0001_initial')]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
